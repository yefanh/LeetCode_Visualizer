'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { getSupabaseClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const router = useRouter();
  const supabase = getSupabaseClient();

  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [mode, setMode] = React.useState<'signin' | 'signup'>('signin');
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!supabase) {
      setError('Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push('/visualizer');
        return;
      }

      const { error } = await supabase.auth.signUp({ email, password });
      if (error) throw error;
      setMessage('Sign-up successful. If email confirmation is enabled, check your inbox.');
    } catch (e: any) {
      setError(e?.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-[#1e1e1e] p-6">
        <h1 className="text-lg font-bold text-slate-200">{mode === 'signin' ? 'Sign in' : 'Create account'}</h1>
        <p className="text-sm text-slate-400 mt-1">Use Supabase email/password auth.</p>

        {!supabase && (
          <div className="mt-4 text-xs text-amber-300">
            Supabase env vars not found. Auth is disabled until configured.
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-6 space-y-3">
          <label className="block">
            <span className="text-xs font-semibold text-slate-400">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-700 bg-[#0b0d10] px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500"
              autoComplete="email"
              required
            />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-slate-400">Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-700 bg-[#0b0d10] px-3 py-2 text-sm text-slate-200 outline-none focus:border-indigo-500"
              autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
              required
            />
          </label>

          {error && <div className="text-xs text-red-400">{error}</div>}
          {message && <div className="text-xs text-emerald-400">{message}</div>}

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Working…' : mode === 'signin' ? 'Sign in' : 'Sign up'}
          </Button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
          <button
            type="button"
            className="hover:text-slate-300"
            onClick={() => {
              setMode((m) => (m === 'signin' ? 'signup' : 'signin'));
              setError(null);
              setMessage(null);
            }}
          >
            {mode === 'signin' ? 'Need an account? Sign up' : 'Have an account? Sign in'}
          </button>

          <button
            type="button"
            className="hover:text-slate-300"
            onClick={() => router.push('/visualizer')}
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
}
