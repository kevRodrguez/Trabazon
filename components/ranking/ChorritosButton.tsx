"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAnonSession } from "@/hooks/useAnonSession";
import { useT } from "@/lib/i18n/client";

/** Saldo de Chorritos (sesión no anónima) o invitación a entrar. Anima "+N Ch" por Realtime de points_ledger. */
export function ChorritosButton({ slug }: { slug: string }) {
  const { t } = useT();
  const { user, isAnonymous } = useAnonSession();
  const [balance, setBalance] = useState<number | null>(null);
  const [plus, setPlus] = useState<number | null>(null);

  useEffect(() => {
    if (!user || isAnonymous) return;
    const supabase = createClient();
    let active = true;
    supabase.rpc("my_balance").then(({ data }) => active && setBalance((data as number | null) ?? 0));
    const channel = supabase
      .channel(`ledger-${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "points_ledger", filter: `user_id=eq.${user.id}` },
        (payload) => {
          const amount = (payload.new as { amount: number }).amount;
          setBalance((b) => (b ?? 0) + amount);
          setPlus(amount);
          setTimeout(() => setPlus(null), 2200);
        },
      )
      .subscribe();
    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [user, isAnonymous]);

  if (!user || isAnonymous) {
    return (
      <Link href={`/entrar?next=/c/${slug}/ranking`} className="sticker-sm press inline-flex min-h-11 items-center gap-1 rounded-full bg-purple px-3 font-bold text-white">
        💧 {t("ranking.enter")}
      </Link>
    );
  }

  return (
    <Link
      href={`/c/${slug}/ranking`}
      aria-label={t("ranking.balanceAria", { n: balance ?? 0 })}
      className="sticker-sm press relative inline-flex min-h-11 items-center gap-1 rounded-full bg-purple px-3 font-bold text-white"
    >
      💧 {balance ?? "…"}
      {plus !== null && (
        <span aria-live="polite" className="sticker-sm absolute -top-7 right-0 animate-bounce rounded-full bg-lime px-2 text-sm text-ink">
          {t("ranking.plus", { n: plus })}
        </span>
      )}
    </Link>
  );
}
