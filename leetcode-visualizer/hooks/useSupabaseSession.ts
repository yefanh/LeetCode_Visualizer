'use client';

import * as React from 'react';
import type { Session } from '@supabase/supabase-js';

import { getSupabaseClient } from '@/lib/supabase/client';

export function useSupabaseSession() {
  const [session, setSession] = React.useState<Session | null>(null);
  const [isConfigured, setIsConfigured] = React.useState(true);

  React.useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setIsConfigured(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });

    return () => {
      sub.subscription.unsubscribe();
    };
  }, []);

  return { session, isConfigured };
}
