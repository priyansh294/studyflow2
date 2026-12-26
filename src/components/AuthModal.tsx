import { useEffect, useState } from 'react';
import { Cloud, HardDrive, KeyRound, LogOut, ShieldCheck, X } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthModalProps {
  open: boolean;
  user: User | null;
  onClose: () => void;
}

type AuthTab = 'signin' | 'signup' | 'reset';

export function AuthModal({ open, user, onClose }: AuthModalProps) {
  const [tab, setTab] = useState<AuthTab>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [status, setStatus] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setStatus(null);
      setPassword('');
      setNewPassword('');
    }
  }, [open, tab]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setStatus(null);
    try {
      if (tab === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setStatus({ kind: 'success', text: 'Signed in successfully.' });
        onClose();
      } else if (tab === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setStatus({
          kind: 'success',
          text: 'Account created! Check your email to confirm your address.',
        });
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: window.location.origin,
        });
        if (error) throw error;
        setStatus({
          kind: 'success',
          text: 'Password reset link sent. Check your inbox.',
        });
      }
    } catch (err) {
      setStatus({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Authentication failed.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || newPassword.length < 6) {
      setStatus({ kind: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      setStatus({ kind: 'success', text: 'Password updated successfully.' });
    } catch (err) {
      setStatus({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Could not update password.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    setBusy(true);
    await supabase.auth.signOut();
    setBusy(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 id="auth-modal-title" className="text-base font-bold text-slate-900 font-display flex items-center gap-2">
            {isSupabaseConfigured ? (
              <>
                <Cloud className="h-4 w-4 text-teal-700" aria-hidden="true" />
                Account &amp; Sync
              </>
            ) : (
              <>
                <HardDrive className="h-4 w-4 text-amber-700" aria-hidden="true" />
                Local Demo Mode
              </>
            )}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {!isSupabaseConfigured ? (
            <>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 leading-relaxed">
                You&apos;re running in <strong>Local Demo Mode</strong>. All habits, ticks, tasks, mood/sleep check-ins, and reflections are saved locally in your browser&apos;s <code className="font-mono">localStorage</code>.
              </div>

              <div className="space-y-2 text-xs text-slate-700">
                <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  Connect Supabase Auth &amp; Postgres (RLS)
                </p>
                <ol className="list-decimal list-inside space-y-1.5 pl-1 leading-relaxed">
                  <li>
                    Run <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">supabase/migrations/0001_studyflow_v2.sql</code> in your Supabase SQL Editor.
                  </li>
                  <li>
                    Verify tenant isolation with <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">supabase/rls_isolation_check.sql</code>.
                  </li>
                  <li>
                    Copy <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">.env.example</code> to <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">.env</code> and set <code className="font-mono text-[11px]">VITE_SUPABASE_URL</code> &amp; <code className="font-mono text-[11px]">VITE_SUPABASE_ANON_KEY</code>.
                  </li>
                  <li>Restart <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">npm run dev</code> to switch to cloud sync + Auth.</li>
                </ol>
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                >
                  Continue in Local Mode
                </button>
              </div>
            </>
          ) : user ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-teal-200 bg-teal-50/70 p-3.5 text-xs">
                <p className="font-semibold text-teal-900">Signed in with Row Level Security</p>
                <p className="mt-0.5 text-slate-700 font-medium">{user.email}</p>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-3 border-t border-slate-100 pt-3">
                <label htmlFor="new-password-input" className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <KeyRound className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                  Change password
                </label>
                <input
                  id="new-password-input"
                  type="password"
                  minLength={6}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 6 characters)"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                >
                  Update password
                </button>
              </form>

              {status && (
                <p
                  role="alert"
                  className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                    status.kind === 'error'
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : 'border-teal-200 bg-teal-50 text-teal-900'
                  }`}
                >
                  {status.text}
                </p>
              )}

              <div className="flex justify-end border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                {(['signin', 'signup', 'reset'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`rounded-lg py-1.5 transition-colors cursor-pointer ${
                      tab === t ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t === 'signin' ? 'Sign in' : t === 'signup' ? 'Sign up' : 'Reset'}
                  </button>
                ))}
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-3">
                <div>
                  <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 mb-1">
                    Email
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@university.edu"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>

                {tab !== 'reset' && (
                  <div>
                    <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700 mb-1">
                      Password
                    </label>
                    <input
                      id="auth-password"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                    />
                  </div>
                )}

                {status && (
                  <p
                    role="alert"
                    className={`rounded-lg border px-3 py-2 text-xs font-medium ${
                      status.kind === 'error'
                        ? 'border-rose-200 bg-rose-50 text-rose-800'
                        : 'border-teal-200 bg-teal-50 text-teal-900'
                    }`}
                  >
                    {status.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
                >
                  {busy
                    ? 'Please wait…'
                    : tab === 'signin'
                      ? 'Sign in'
                      : tab === 'signup'
                        ? 'Create account'
                        : 'Send password reset link'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
