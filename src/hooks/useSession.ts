"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";

export function useSession() {
  const [state, setState] = useState<{ user: User | null; loading: boolean }>({
    user: null,
    loading: true,
  });

  useEffect(() => {
    if (!supabaseConfigured) {
      setState({ user: null, loading: false });
      return;
    }
    const sb = getSupabase();
    sb.auth.getSession().then(({ data }) =>
      setState({ user: data.session?.user ?? null, loading: false })
    );
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) =>
      setState({ user: session?.user ?? null, loading: false })
    );
    return () => sub.subscription.unsubscribe();
  }, []);

  return state;
}
