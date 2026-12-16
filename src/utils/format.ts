import type { SupportedMimeType } from '../types/media';

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exponent);
  const decimals = exponent === 0 ? 0 : value >= 100 ? 0 : value >= 10 ? 1 : 2;
  return `${value.toFixed(decimals)} ${units[exponent]}`;
}

export function formatDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function formatMimeLabel(mimeType: SupportedMimeType | string): string {
  switch (mimeType) {
    case 'image/jpeg':
      return 'JPG';
    case 'image/png':
      return 'PNG';
    case 'image/webp':
      return 'WEBP';
    default:
      return mimeType.toUpperCase();
  }
}

export function stripFileExtension(filename: string): string {
  const lastDot = filename.lastIndexOf('.');
  if (lastDot <= 0) return filename.trim() || 'image';
  return filename.slice(0, lastDot).trim() || 'image';
}

export function sanitizeSlug(input: string, fallback = 'asset'): string {
  const cleaned = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getFriendlyErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'No internet connection detected. Check your network and try again.';
  }

  if (error instanceof Error) {
    const msg = error.message || '';
    const lower = msg.toLowerCase();

    if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('load failed')) {
      return 'Unable to connect to Supabase. Verify your internet connection and Supabase URL.';
    }
    if (lower.includes('invalid login credentials')) {
      return 'Incorrect email or password. Please verify your administrator credentials.';
    }
    if (lower.includes('email not confirmed')) {
      return 'This administrator account email has not been confirmed in Supabase Authentication.';
    }
    if (lower.includes('jwt expired') || lower.includes('session_not_found') || lower.includes('refresh_token')) {
      return 'Your session has expired. Please sign in again.';
    }
    if (lower.includes('row-level security') || lower.includes('permission denied') || lower.includes('42501')) {
      return 'Permission denied by Supabase security policy. Ensure this account is registered in public.admin_users.';
    }
    if (lower.includes('duplicate key') || lower.includes('23505')) {
      return 'An item with this name or path already exists.';
    }
    if (lower.includes('foreign key') || lower.includes('23503')) {
      return 'This folder cannot be removed while images or subfolders reference it.';
    }
    if (lower.includes('relation') && lower.includes('does not exist')) {
      return 'Database tables are not set up yet. Run the SQL migrations in supabase/migrations first.';
    }
    return msg || fallback;
  }

  if (typeof error === 'string' && error.trim()) {
    return error;
  }

  return fallback;
}
