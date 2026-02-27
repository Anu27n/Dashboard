import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(amount: number, currency = 'INR'): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatTime(date: string | Date): string {
  return new Date(date).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function timeSince(date: string | Date): string {
  const now = new Date();
  const past = new Date(date);
  const diff = Math.floor((now.getTime() - past.getTime()) / 1000);

  if (diff < 60) return `${diff}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return `${Math.floor(diff / 86400)}d`;
}

export function getFoodTypeColor(type: string): string {
  switch (type) {
    case 'veg': return 'text-green-600';
    case 'non_veg': return 'text-red-600';
    case 'egg': return 'text-amber-600';
    case 'vegan': return 'text-emerald-600';
    default: return 'text-gray-600';
  }
}

export function getFoodTypeIcon(type: string): string {
  switch (type) {
    case 'veg': return '🟢';
    case 'non_veg': return '🔴';
    case 'egg': return '🟡';
    case 'vegan': return '🌱';
    default: return '⚪';
  }
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'draft': return 'badge-neutral';
    case 'placed':
    case 'confirmed': return 'badge-info';
    case 'preparing': return 'badge-warning';
    case 'ready':
    case 'served': return 'badge-success';
    case 'completed': return 'badge-success';
    case 'cancelled': return 'badge-danger';
    default: return 'badge-neutral';
  }
}

export function getPaymentStatusColor(status: string): string {
  switch (status) {
    case 'paid': return 'badge-success';
    case 'partial': return 'badge-warning';
    case 'pending': return 'badge-danger';
    case 'refunded': return 'badge-info';
    default: return 'badge-neutral';
  }
}
