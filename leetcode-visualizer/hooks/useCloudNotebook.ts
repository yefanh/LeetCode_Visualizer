'use client';

import * as React from 'react';
import type { Session } from '@supabase/supabase-js';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getSupabaseClient } from '@/lib/supabase/client';
import type { ProblemsState } from '@/stores/visualizer-store';

type NotebookRow = {
  user_id: string;
  updated_at: string;
  problems: ProblemsState;
};

export function useCloudNotebook(opts: {
  supabaseConfigured: boolean;
  session: Session | null;
  setStatus: (msg: string | null) => void;
}) {
  const { supabaseConfigured, session, setStatus } = opts;
  const queryClient = useQueryClient();

  const enabled = supabaseConfigured && !!session;
  const userId = session?.user?.id;

  const fetchNotebook = React.useCallback(async (): Promise<NotebookRow | null> => {
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase not configured.');
    if (!userId) throw new Error('Missing user.');

    const { data, error } = await supabase
      .from('user_notebooks')
      .select('user_id, updated_at, problems')
      .eq('user_id', userId)
      .maybeSingle<NotebookRow>();

    if (error) throw error;
    return data ?? null;
  }, [userId]);

  const notebookQuery = useQuery({
    queryKey: ['cloudNotebook', userId],
    enabled,
    queryFn: fetchNotebook,
    retry: 1,
  });

  const backupMutation = useMutation({
    mutationFn: async (vars: { problems: ProblemsState }) => {
      const supabase = getSupabaseClient();
      if (!supabase) throw new Error('Supabase not configured.');
      if (!userId) throw new Error('Login to back up.');

      const { error } = await supabase.from('user_notebooks').upsert(
        {
          user_id: userId,
          updated_at: new Date().toISOString(),
          problems: vars.problems,
        },
        { onConflict: 'user_id' },
      );

      if (error) throw error;
      return true;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cloudNotebook', userId] });
    },
  });

  const backupProblems = React.useCallback(
    async (problems: ProblemsState, opts?: { silent?: boolean }) => {
      const silent = !!opts?.silent;
      if (!silent) setStatus(null);

      if (!supabaseConfigured) {
        if (!silent) setStatus('Supabase not configured.');
        return { ok: false as const };
      }
      if (!session) {
        if (!silent) setStatus('Login to back up.');
        return { ok: false as const };
      }

      try {
        if (!silent) setStatus('Backing up notebook…');
        await backupMutation.mutateAsync({ problems });
        if (!silent) setStatus('Notebook backed up.');
        return { ok: true as const };
      } catch (e: any) {
        if (!silent) setStatus(e?.message || String(e));
        return { ok: false as const };
      }
    },
    [backupMutation, session, setStatus, supabaseConfigured],
  );

  const restoreProblems = React.useCallback(
    async (opts?: { silent?: boolean }) => {
      const silent = !!opts?.silent;
      if (!silent) setStatus(null);

      if (!supabaseConfigured) {
        if (!silent) setStatus('Supabase not configured.');
        return { ok: false as const, problems: null as ProblemsState | null };
      }
      if (!session) {
        if (!silent) setStatus('Login to restore.');
        return { ok: false as const, problems: null as ProblemsState | null };
      }

      try {
        if (!silent) setStatus('Restoring notebook…');
        const data = await queryClient.fetchQuery<NotebookRow | null>({
          queryKey: ['cloudNotebook', userId],
          queryFn: fetchNotebook,
        });

        if (!data) {
          if (!silent) setStatus('No cloud notebook found yet.');
          return { ok: false as const, problems: null as ProblemsState | null };
        }

        if (!silent) setStatus('Notebook restored.');
        return { ok: true as const, problems: data.problems };
      } catch (e: any) {
        if (!silent) setStatus(e?.message || String(e));
        return { ok: false as const, problems: null as ProblemsState | null };
      }
    },
    [fetchNotebook, queryClient, session, setStatus, supabaseConfigured, userId],
  );

  return {
    notebookQuery,
    backupProblems,
    restoreProblems,
    isBackingUp: backupMutation.isPending,
  };
}
