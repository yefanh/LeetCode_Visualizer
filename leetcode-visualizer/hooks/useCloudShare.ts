'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import type { Session } from '@supabase/supabase-js';

import { getSupabaseClient } from '@/lib/supabase/client';
import type { SimulationStep } from '@/types';

export function useCloudShare(opts: {
  supabaseConfigured: boolean;
  session: Session | null;
  selectedTypeId: string;
  code: string;
  inputsText: string;
  steps: SimulationStep[];
  setStatus: (msg: string | null) => void;
}) {
  const { supabaseConfigured, session, selectedTypeId, code, inputsText, steps, setStatus } = opts;
  const router = useRouter();

  const handleAuthClick = React.useCallback(async () => {
    if (!supabaseConfigured) return;

    if (!session) {
      router.push('/login');
      return;
    }

    const supabase = getSupabaseClient();
    await supabase?.auth.signOut();
  }, [supabaseConfigured, session, router]);

  const handleShare = React.useCallback(async () => {
    setStatus(null);

    if (!supabaseConfigured) {
      setStatus('Supabase not configured.');
      return;
    }
    if (!session) {
      router.push('/login');
      return;
    }
    if (steps.length === 0) {
      setStatus('Run first to generate steps.');
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      setStatus('Supabase not configured.');
      return;
    }

    try {
      setStatus('Creating share link…');

      const { data, error } = await supabase
        .from('run_snapshots')
        .insert({
          user_id: session.user.id,
          selected_type_id: selectedTypeId,
          code,
          inputs_text: inputsText,
          steps,
          is_public: true,
        })
        .select('id')
        .single<{ id: string }>();

      if (error) throw error;

      const url = `${window.location.origin}/share/${data.id}`;
      try {
        await navigator.clipboard.writeText(url);
        setStatus('Share link copied.');
      } catch {
        window.prompt('Copy share link:', url);
        setStatus('Share link ready.');
      }
    } catch (e: any) {
      setStatus(e?.message || String(e));
    }
  }, [supabaseConfigured, session, selectedTypeId, code, inputsText, steps, router, setStatus]);

  return { handleAuthClick, handleShare };
}
