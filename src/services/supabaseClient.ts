import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const STORAGE_BUCKET = 'minemart-images';

const hasImportMetaEnv = typeof import.meta !== 'undefined' && Boolean(import.meta.env);

const rawUrl =
  typeof import.meta.env?.VITE_SUPABASE_URL === 'string'
    ? import.meta.env.VITE_SUPABASE_URL.trim()
    : '';
const rawAnonKey =
  typeof import.meta.env?.VITE_SUPABASE_ANON_KEY === 'string'
    ? import.meta.env.VITE_SUPABASE_ANON_KEY.trim()
    : '';

function validateUrl(url: string): string | null {
  if (!url) {
    return 'VITE_SUPABASE_URL is missing.';
  }
  if (url.includes('your-project-ref')) {
    return 'VITE_SUPABASE_URL still contains a placeholder value.';
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return 'VITE_SUPABASE_URL must use https:// or http://.';
    }
    return null;
  } catch {
    return 'VITE_SUPABASE_URL is not a valid URL.';
  }
}

function validatePublishableKey(key: string): string | null {
  if (!key) {
    return 'VITE_SUPABASE_ANON_KEY is missing.';
  }
  if (key.includes('your-supabase')) {
    return 'VITE_SUPABASE_ANON_KEY still contains a placeholder value.';
  }
  if (key.startsWith('sb_secret_')) {
    return 'VITE_SUPABASE_ANON_KEY must be a Publishable Key (sb_publishable_...) or anon JWT, never a secret key.';
  }
  const isPublishable = key.startsWith('sb_publishable_');
  const isJwtAnon = key.startsWith('eyJ') && key.split('.').length === 3;
  if (!isPublishable && !isJwtAnon && key.length < 20) {
    return 'VITE_SUPABASE_ANON_KEY does not match a valid Supabase Publishable Key format.';
  }
  return null;
}

const urlIssue = validateUrl(rawUrl);
const keyIssue = validatePublishableKey(rawAnonKey);

export const missingConfigVars: string[] = [
  ...(!rawUrl ? ['VITE_SUPABASE_URL'] : []),
  ...(!rawAnonKey ? ['VITE_SUPABASE_ANON_KEY'] : []),
];

export const configIssues: string[] = [
  ...(urlIssue ? [urlIssue] : []),
  ...(keyIssue ? [keyIssue] : []),
];

export const configurationErrorMessage: string | null =
  configIssues.length > 0 ? configIssues.join(' ') : null;

export const supabaseUrl = rawUrl.replace(/\/+$/, '');
export const supabaseAnonKey = rawAnonKey;
export const isSupabaseConfigured = configIssues.length === 0;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const supabaseEnvDiagnostics = {
  hasImportMetaEnv,
  hasSupabaseUrl: Boolean(rawUrl),
  hasSupabaseAnonKey: Boolean(rawAnonKey),
  isClientInitialized: Boolean(supabase),
} as const;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      configurationErrorMessage ??
        'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }
  return supabase;
}
