import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Settings } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { configIssues, supabaseEnvDiagnostics } from '../services/supabaseClient';
import { getFriendlyErrorMessage } from '../utils/format';

export function LoginPage() {
  const { session, isAuthorizedAdmin, isLoading, isConfigured, authError, login, clearAuthError } =
    useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';

  if (!isLoading && session && isAuthorizedAdmin) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthError();
    setLocalError(null);
    setSubmitting(true);

    try {
      await login(email, password);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setLocalError(getFriendlyErrorMessage(err, 'Invalid administrator credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = localError || authError;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto">
        <div className="text-center mb-8">
          <div className="w-11 h-11 rounded-xl bg-slate-900 text-white font-display font-bold text-lg flex items-center justify-center mx-auto mb-4">
            M
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">MineMart Image Hub</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Private asset hosting and direct URL management
          </p>
        </div>

        {!isConfigured ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
                <Settings className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Supabase Environment Required
                </h2>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                  Connect your Supabase project before signing in. Vite reads these from <span className="font-mono">.env</span> or environment secrets (not <span className="font-mono">.env.example</span>).
                </p>
              </div>
            </div>

            {configIssues.length > 0 ? (
              <div
                role="alert"
                className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1"
              >
                {configIssues.map((issue) => (
                  <div key={issue}>{issue}</div>
                ))}
              </div>
            ) : null}

            <div className="bg-slate-900 text-slate-100 rounded-lg p-3.5 font-mono text-xs space-y-1 overflow-x-auto">
              <div>VITE_SUPABASE_URL=https://your-project.supabase.co</div>
              <div>VITE_SUPABASE_ANON_KEY=sb_publishable_...</div>
            </div>

            <ol className="text-xs text-slate-600 space-y-1.5 list-decimal pl-4 leading-relaxed">
              <li>Add <span className="font-mono">VITE_SUPABASE_URL</span> and <span className="font-mono">VITE_SUPABASE_ANON_KEY</span> in the Google AI Studio <strong>Secrets</strong> panel (or in <span className="font-mono">.env</span>) and refresh the Preview.</li>
              <li>Run the SQL migrations in <span className="font-mono">supabase/migrations/</span> inside Supabase SQL Editor.</li>
              <li>Create the single administrator user in Supabase Authentication and add them to <span className="font-mono">public.admin_users</span>.</li>
            </ol>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-5">
              <Lock className="w-3.5 h-3.5" />
              <span>Administrator Sign In</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="admin-email" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@minemart.com"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700">
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-blue-600 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full px-3.5 py-2.5 pr-10 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {displayError ? (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700 leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{displayError}</span>
                </div>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[42px] rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
              </button>
            </form>
          </div>
        )}

        <div className="mt-4 bg-white border border-slate-200 rounded-xl p-4 text-xs text-slate-600 space-y-1.5">
          <div className="font-medium text-slate-800">Environment Diagnostics (Safe)</div>
          <div className="font-mono flex items-center justify-between">
            <span>import.meta.env</span>
            <span className={supabaseEnvDiagnostics.hasImportMetaEnv ? 'text-emerald-700' : 'text-red-700'}>
              {supabaseEnvDiagnostics.hasImportMetaEnv ? 'available' : 'missing'}
            </span>
          </div>
          <div className="font-mono flex items-center justify-between">
            <span>VITE_SUPABASE_URL</span>
            <span className={supabaseEnvDiagnostics.hasSupabaseUrl ? 'text-emerald-700' : 'text-red-700'}>
              {supabaseEnvDiagnostics.hasSupabaseUrl ? 'available' : 'missing'}
            </span>
          </div>
          <div className="font-mono flex items-center justify-between">
            <span>VITE_SUPABASE_ANON_KEY</span>
            <span className={supabaseEnvDiagnostics.hasSupabaseAnonKey ? 'text-emerald-700' : 'text-red-700'}>
              {supabaseEnvDiagnostics.hasSupabaseAnonKey ? 'available' : 'missing'}
            </span>
          </div>
          <div className="font-mono flex items-center justify-between">
            <span>Supabase Client</span>
            <span className={supabaseEnvDiagnostics.isClientInitialized ? 'text-emerald-700' : 'text-amber-700'}>
              {supabaseEnvDiagnostics.isClientInitialized ? 'initialized' : 'not initialized'}
            </span>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-400">
          Private workspace for MineMart fashion brand administration. Public registration is disabled.
        </p>
      </div>
    </div>
  );
}
