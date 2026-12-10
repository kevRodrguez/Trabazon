"use client";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

/** Garantiza una sesión (anónima si no hay otra). Devuelve el usuario actual. */
export function useAnonSession() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      let u = data.session?.user ?? null;
      if (!u) {
        const res = await supabase.auth.signInAnonymously();
        u = res.data.user ?? null;
      }
      if (active) {
        setUser(u);
        setReady(true);
      }
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUser(session?.user ?? null));
    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  return { user, ready, isAnonymous: user?.is_anonymous ?? true };
}
