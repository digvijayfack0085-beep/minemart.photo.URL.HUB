import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { getFriendlyErrorMessage } from '../utils/format';
import { isSupabaseConfigured, requireSupabase, supabase } from './supabaseClient';

export interface AdminAuthCheckResult {
  isAdmin: boolean;
  schemaMissing?: boolean;
  error?: string;
}

export async function verifyAdminMembership(user: User | null): Promise<AdminAuthCheckResult> {
  if (!user) {
    return { isAdmin: false };
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('admin_users')
    .select('id, email, user_id')
    .or(`user_id.eq.${user.id},email.ilike.${user.email ?? ''}`)
    .limit(1);

  if (error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('relation') && lower.includes('does not exist')) {
      return {
        isAdmin: false,
        schemaMissing: true,
        error: 'Database tables are missing. Run the SQL migrations in supabase/migrations first.',
      };
    }
    return {
      isAdmin: false,
      error: getFriendlyErrorMessage(error, 'Failed to verify administrator permissions.'),
    };
  }

  if (!data || data.length === 0) {
    return {
      isAdmin: false,
      error: 'Access denied. This account is not registered as an authorized MineMart administrator.',
    };
  }

  return { isAdmin: true };
}

export async function signInAdmin(email: string, password: string): Promise<Session> {
  const client = requireSupabase();
  const trimmedEmail = email.trim();

  if (!trimmedEmail || !password) {
    throw new Error('Enter both your administrator email and password.');
  }

  const { data, error } = await client.auth.signInWithPassword({
    email: trimmedEmail,
    password,
  });

  if (error || !data.session || !data.user) {
    throw new Error(getFriendlyErrorMessage(error, 'Invalid email or password.'));
  }

  const adminCheck = await verifyAdminMembership(data.user);
  if (!adminCheck.isAdmin) {
    await client.auth.signOut();
    throw new Error(
      adminCheck.error ?? 'Access denied. This account is not authorized to access MineMart Image Hub.'
    );
  }

  return data.session;
}

export async function signOutAdmin(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Failed to sign out.'));
  }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const client = requireSupabase();
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    throw new Error('Enter your administrator email address.');
  }

  const redirectTo = Linking.createURL('reset-password');
  const { error } = await client.auth.resetPasswordForEmail(trimmedEmail, {
    redirectTo,
  });

  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Could not send password reset email.'));
  }
}

export async function updateAdminPassword(newPassword: string): Promise<void> {
  const client = requireSupabase();
  if (newPassword.length < 8) {
    throw new Error('Password must be at least 8 characters long.');
  }

  const { error } = await client.auth.updateUser({ password: newPassword });
  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Could not update password.'));
  }
}

export async function getActiveSession(): Promise<Session | null> {
  if (!isSupabaseConfigured || !supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    throw new Error(getFriendlyErrorMessage(error, 'Unable to read authentication session.'));
  }
  return data.session;
}

export function subscribeToAuthChanges(
  callback: (event: AuthChangeEvent, session: Session | null) => void
): () => void {
  if (!supabase) return () => {};
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(callback);
  return () => subscription.unsubscribe();
}
