import * as SecureStore from 'expo-secure-store';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const STORAGE_BUCKET = 'minemart-images';

const rawUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
const rawAnonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();
const rawShortBase = (process.env.EXPO_PUBLIC_SHORT_URL_BASE ?? '').trim();

function validateUrl(url: string): string | null {
  if (!url) {
    return 'EXPO_PUBLIC_SUPABASE_URL is missing.';
  }
  if (url.includes('your-project-ref')) {
    return 'EXPO_PUBLIC_SUPABASE_URL still contains a placeholder value.';
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return 'EXPO_PUBLIC_SUPABASE_URL must use https:// or http://.';
    }
    return null;
  } catch {
    return 'EXPO_PUBLIC_SUPABASE_URL is not a valid URL.';
  }
}

function validatePublishableKey(key: string): string | null {
  if (!key) {
    return 'EXPO_PUBLIC_SUPABASE_ANON_KEY is missing.';
  }
  if (key.includes('your-supabase')) {
    return 'EXPO_PUBLIC_SUPABASE_ANON_KEY still contains a placeholder value.';
  }
  if (key.startsWith('sb_secret_')) {
    return 'EXPO_PUBLIC_SUPABASE_ANON_KEY must be a Publishable Key (sb_publishable_...) or anon JWT, never a secret key.';
  }
  const isPublishable = key.startsWith('sb_publishable_');
  const isJwtAnon = key.startsWith('eyJ') && key.split('.').length === 3;
  if (!isPublishable && !isJwtAnon && key.length < 20) {
    return 'EXPO_PUBLIC_SUPABASE_ANON_KEY does not match a valid Supabase Publishable Key format.';
  }
  return null;
}

const urlIssue = validateUrl(rawUrl);
const keyIssue = validatePublishableKey(rawAnonKey);

export const configIssues: string[] = [
  ...(urlIssue ? [urlIssue] : []),
  ...(keyIssue ? [keyIssue] : []),
];

export const configurationErrorMessage: string | null =
  configIssues.length > 0 ? configIssues.join(' ') : null;

export const supabaseUrl = rawUrl.replace(/\/+$/, '');
export const supabaseAnonKey = rawAnonKey;
export const shortUrlBase =
  rawShortBase && !validateUrl(rawShortBase) ? rawShortBase.replace(/\/+$/, '') : '';

export const isSupabaseConfigured = configIssues.length === 0;

const SecureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: SecureStoreAdapter,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      configurationErrorMessage ??
        'Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in mobile/.env.'
    );
  }
  return supabase;
}
