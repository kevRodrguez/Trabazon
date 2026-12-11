"use client";
import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/lib/i18n/client";

export function EnterForm({ next }: { next: string }) {
  const { t } = useT();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError(null);
    const supabase = createClient();
    const emailRedirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(`/registro?next=${next}`)}`;
    const { data } = await supabase.auth.getSession();
    const anon = data.session?.user?.is_anonymous;
    // Con sesión anónima: vinculamos el correo a ese usuario (conserva sus reportes).
    let res = anon
      ? await supabase.auth.updateUser({ email }, { emailRedirectTo })
      : await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo } });
    // Si el correo ya pertenece a otra cuenta, entramos a esa cuenta.
    if (res.error && anon) res = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo } });
    if (res.error) {
      setError(res.error.message);
      setState("idle");
      return;
    }
    setState("sent");
  }

  if (state === "sent") {
    return (
      <div className="sticker rounded-3xl bg-lime p-5">
        <h2 className="display text-2xl">{t("ranking.login.checkTitle")}</h2>
        <p className="mt-1">{t("ranking.login.checkText")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="label">{t("ranking.login.email")}</span>
        <input
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="sticker-sm min-h-12 rounded-2xl bg-white px-4 text-base"
        />
      </label>
      <button disabled={state === "sending"} className="sticker press min-h-12 rounded-full bg-purple px-5 font-bold text-white disabled:opacity-60">
        {state === "sending" ? t("ranking.login.sending") : t("ranking.login.send")}
      </button>
      <p className="text-sm text-ink-soft">{t("ranking.login.noPassword")}</p>
      {error && <p role="alert" className="text-cerrado">{t("ranking.login.error", { msg: error })}</p>}
      <Link href={next} className="inline-flex min-h-11 items-center justify-center text-sm underline">
        {t("ranking.login.skip")}
      </Link>
    </form>
  );
}
