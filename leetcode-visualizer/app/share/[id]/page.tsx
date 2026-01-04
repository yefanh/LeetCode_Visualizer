'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';

import App from '@/App';
import { Button } from '@/components/ui/button';
import { getSupabaseClient } from '@/lib/supabase/client';
import { useVisualizerStore } from '@/stores/visualizer-store';
import type { SimulationStep } from '@/types';

type SnapshotRow = {
  id: string;
  selected_type_id: string;
  code: string;
  inputs_text: string;
  steps: SimulationStep[];
};

export default function SharePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const hydrateFromSnapshot = useVisualizerStore(s => s.hydrateFromSnapshot);

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setError('Supabase is not configured.');
      setLoading(false);
      return;
    }

    const id = params?.id;
    if (!id) {
      setError('Missing snapshot id.');
      setLoading(false);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const { data, error } = await supabase
          .from('run_snapshots')
          .select('id, selected_type_id, code, inputs_text, steps')
          .eq('id', id)
          .single<SnapshotRow>();

        if (cancelled) return;

        if (error) throw error;
        hydrateFromSnapshot({
          selectedTypeId: data.selected_type_id,
          code: data.code,
          inputsText: data.inputs_text,
          steps: (data.steps as any) ?? [],
        });
      } catch (e: any) {
        if (!cancelled) setError(e?.message || String(e));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [params?.id, hydrateFromSnapshot]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400">
        Loading snapshot…
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-xl border border-slate-700 bg-[#1e1e1e] p-6">
          <div className="text-sm text-red-400">{error}</div>
          <div className="mt-4 flex gap-2">
            <Button onClick={() => router.push('/visualizer')}>Go to Visualizer</Button>
          </div>
        </div>
      </div>
    );
  }

  return <App />;
}
