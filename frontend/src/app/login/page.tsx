'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Eye, EyeOff, LogIn, Hash } from 'lucide-react';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/lib/store';
import { cn } from '@/lib/utils';

const OWNER_USER = {
  id: 'user-001',
  name: 'Anubhav',
  email: 'anubhav@restaurantos.com',
  phone: '9999999999',
  role: 'owner',
  roles: [{ name: 'owner' }],
  branches: [{ id: 'branch-001', name: 'Main Branch' }],
  tenant: { id: 'tenant-001', name: 'Anubhav Restaurant', slug: 'anubhav-restaurant' },
};

const CORRECT_PIN = '2716';

export default function LoginPage() {
  const router = useRouter();
  const { setAuth, token } = useAuthStore();
  const pinContainerRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<'pin' | 'email'>('pin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [shake, setShake] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // If already logged in, redirect to POS
  useEffect(() => {
    if (token) router.replace('/pos');
  }, [token, router]);

  const doLogin = useCallback(() => {
    setIsLoggingIn(true);
    setAuth('auth-token-' + Date.now(), OWNER_USER as any);
    toast.success(`Welcome back, Anubhav!`);
    setTimeout(() => router.replace('/pos'), 100);
  }, [setAuth, router]);

  const handlePinComplete = useCallback((fullPin: string) => {
    if (fullPin === CORRECT_PIN) {
      doLogin();
    } else {
      // Try backend first
      authApi.pinLogin({ pin: fullPin, tenant_id: '' })
        .then((res) => {
          const { token: t, user } = res.data;
          setAuth(t, user);
          toast.success(`Welcome, ${user.name}!`);
          router.replace('/pos');
        })
        .catch(() => {
          setShake(true);
          toast.error('Wrong PIN');
          setTimeout(() => { setShake(false); setPin(''); }, 500);
        });
    }
  }, [doLogin, setAuth, router]);

  // Handle digit input
  const handlePinDigit = useCallback((digit: string) => {
    if (isLoggingIn) return;
    setPin((prev) => {
      if (prev.length >= 4) return prev;
      const newPin = prev + digit;
      if (newPin.length === 4) {
        setTimeout(() => handlePinComplete(newPin), 200);
      }
      return newPin;
    });
  }, [handlePinComplete, isLoggingIn]);

  const handlePinBackspace = useCallback(() => {
    if (isLoggingIn) return;
    setPin((p) => p.slice(0, -1));
  }, [isLoggingIn]);

  // ★ Keyboard support — listen for number keys globally when PIN tab is active
  useEffect(() => {
    if (mode !== 'pin') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't capture if typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handlePinDigit(e.key);
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        handlePinBackspace();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mode, handlePinDigit, handlePinBackspace]);

  // Focus the PIN container on mount so keyboard works immediately
  useEffect(() => {
    if (mode === 'pin') pinContainerRef.current?.focus();
  }, [mode]);

  // Email login
  const loginMutation = useMutation({
    mutationFn: () => authApi.login({ email, password }),
    onSuccess: (res) => {
      const { token: t, user } = res.data;
      setAuth(t, user);
      toast.success(`Welcome, ${user.name}!`);
      router.replace('/pos');
    },
    onError: (err: any) => {
      if (!err?.response) {
        // Backend unreachable — use hardcoded login
        doLogin();
      } else {
        toast.error(err?.response?.data?.message || 'Invalid credentials');
      }
    },
  });

  return (
    <div className="min-h-screen min-h-[100dvh] bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 flex items-center justify-center p-3 sm:p-6">
      <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-[420px] overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-700 px-6 py-6 sm:py-8 text-center text-white">
          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3 backdrop-blur-sm">
            <span className="text-2xl sm:text-3xl font-black">R</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold">RestaurantOS</h1>
          <p className="text-primary-200 text-xs sm:text-sm mt-1">Enter your PIN to continue</p>
        </div>

        {/* Mode Toggle */}
        <div className="flex border-b border-surface-200">
          <button
            onClick={() => setMode('pin')}
            className={cn(
              'flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors',
              mode === 'pin' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-surface-400'
            )}
          >
            <Hash size={16} /> PIN
          </button>
          <button
            onClick={() => setMode('email')}
            className={cn(
              'flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors',
              mode === 'email' ? 'text-primary-600 border-b-2 border-primary-600' : 'text-surface-400'
            )}
          >
            <LogIn size={16} /> Email
          </button>
        </div>

        <div className="p-5 sm:p-6">
          {mode === 'pin' ? (
            <div
              ref={pinContainerRef}
              tabIndex={0}
              className="outline-none space-y-5 sm:space-y-6"
            >
              {/* PIN dots */}
              <div className={cn('flex justify-center gap-4 sm:gap-5', shake && 'animate-shake')}>
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className={cn(
                      'w-4 h-4 sm:w-5 sm:h-5 rounded-full transition-all duration-200 ease-out',
                      pin.length > i
                        ? 'bg-primary-600 scale-125 shadow-md shadow-primary-200'
                        : 'bg-surface-200 border-2 border-surface-300'
                    )}
                  />
                ))}
              </div>

              <p className="text-center text-xs text-surface-400">
                Type on your keyboard or tap below
              </p>

              {/* PIN pad */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3 max-w-[260px] sm:max-w-[280px] mx-auto">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((key) => {
                  if (key === '') return <div key="empty" />;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => (key === '⌫' ? handlePinBackspace() : handlePinDigit(key))}
                      disabled={isLoggingIn}
                      className={cn(
                        'w-full aspect-square rounded-2xl text-xl sm:text-2xl font-semibold transition-all duration-100',
                        'active:scale-90 active:bg-primary-100 select-none',
                        'focus:outline-none focus:ring-2 focus:ring-primary-300',
                        key === '⌫'
                          ? 'bg-red-50 text-red-500 text-base sm:text-lg hover:bg-red-100'
                          : 'bg-surface-100 text-surface-800 hover:bg-surface-200'
                      )}
                    >
                      {key}
                    </button>
                  );
                })}
              </div>

              {isLoggingIn && (
                <div className="flex justify-center">
                  <span className="animate-spin inline-block w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full" />
                </div>
              )}
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loginMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1.5">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  required
                  autoFocus
                  className="input py-3"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="input pr-11 py-3"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-400 p-1"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginMutation.isPending}
                className="btn-primary w-full py-3 text-base font-semibold"
              >
                {loginMutation.isPending ? (
                  <span className="animate-spin inline-block w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                ) : (
                  'Sign In'
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
