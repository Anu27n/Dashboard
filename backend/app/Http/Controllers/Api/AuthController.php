<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant;
use App\Models\User;
use App\Models\Role;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    /**
     * Register a new tenant + owner
     */
    public function register(Request $request): JsonResponse
    {
        $request->validate([
            'restaurant_name' => 'required|string|max:255',
            'name' => 'required|string|max:255',
            'email' => 'required|email',
            'phone' => 'nullable|string|max:20',
            'password' => 'required|string|min:8|confirmed',
        ]);

        // Create tenant
        $tenant = Tenant::create([
            'name' => $request->restaurant_name,
            'slug' => Str::slug($request->restaurant_name) . '-' . Str::random(4),
            'email' => $request->email,
            'phone' => $request->phone,
            'status' => 'trial',
            'trial_ends_at' => now()->addDays(14),
        ]);

        // Create default roles
        $this->createDefaultRoles($tenant);

        // Create owner user
        $user = User::withoutGlobalScopes()->create([
            'tenant_id' => $tenant->id,
            'name' => $request->name,
            'email' => $request->email,
            'phone' => $request->phone,
            'password' => Hash::make($request->password),
        ]);

        // Assign owner role
        $ownerRole = Role::where('tenant_id', $tenant->id)->where('name', 'owner')->first();
        if ($ownerRole) {
            $user->roles()->attach($ownerRole->id);
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'user' => $user->load('roles'),
            'tenant' => $tenant,
            'token' => $token,
        ], 201);
    }

    /**
     * Login
     */
    public function login(Request $request): JsonResponse
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::withoutGlobalScopes()
            ->where('email', $request->email)
            ->where('is_active', true)
            ->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['The provided credentials are incorrect.'],
            ]);
        }

        // Check tenant is active
        if (!$user->tenant->isActive()) {
            return response()->json([
                'message' => 'Your account has been suspended. Please contact support.',
            ], 403);
        }

        $user->update([
            'last_login_at' => now(),
            'last_login_ip' => $request->ip(),
        ]);

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'user' => $user->load('roles', 'branches'),
            'tenant' => $user->tenant,
            'token' => $token,
        ]);
    }

    /**
     * PIN-based quick login (for POS)
     */
    public function pinLogin(Request $request): JsonResponse
    {
        $request->validate([
            'pin' => 'required|string|size:4',
            'tenant_id' => 'required|uuid',
        ]);

        $user = User::withoutGlobalScopes()
            ->where('tenant_id', $request->tenant_id)
            ->where('pin', $request->pin)
            ->where('is_active', true)
            ->first();

        if (!$user) {
            throw ValidationException::withMessages([
                'pin' => ['Invalid PIN.'],
            ]);
        }

        $token = $user->createToken('pos-token')->plainTextToken;

        return response()->json([
            'user' => $user->load('roles', 'branches'),
            'token' => $token,
        ]);
    }

    /**
     * Logout
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out successfully']);
    }

    /**
     * Get authenticated user
     */
    public function me(Request $request): JsonResponse
    {
        return response()->json([
            'user' => $request->user()->load('roles', 'branches', 'tenant'),
        ]);
    }

    // ── Private Helpers ────────────────────────────

    private function createDefaultRoles(Tenant $tenant): void
    {
        $roles = ['owner', 'manager', 'cashier', 'waiter', 'kitchen', 'accountant'];

        foreach ($roles as $role) {
            Role::create([
                'tenant_id' => $tenant->id,
                'name' => $role,
                'guard_name' => 'sanctum',
            ]);
        }
    }
}
