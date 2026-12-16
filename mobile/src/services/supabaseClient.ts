import * as SecureStore from 'expo-secure-store';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const STORAGE_BUCKET = 'minemart-images';

const rawUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
const rawAnonKey = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();
const rawShortBase = (process.env.EXPO_PUBLIC_SHORT_URL_BASE ?? '').trim();

function isValidConfiguredUrl(url: string): boolean {
  if (!url || url.includes('your-project-ref')) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isValidConfiguredKey(key: string): boolean {
  return Boolean(key && !key.includes('your-supabase'));
}

export const supabaseUrl = rawUrl.replace(/\/+$/, '');
export const supabaseAnonKey = rawAnonKey;
export const shortUrlBase = isValidConfiguredUrl(rawShortBase)
  ? rawShortBase.replace(/\/+$/, '')
  : '';

export const isSupabaseConfigured =
  isValidConfiguredUrl(supabaseUrl) && isValidConfiguredKey(supabaseAnonKey);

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
      'Supabase is not configured. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in mobile/.env.'
    );
  }
  return supabase;
}
