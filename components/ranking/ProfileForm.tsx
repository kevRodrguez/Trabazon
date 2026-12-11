"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/lib/i18n/client";
import { Avatar, AVATARS } from "@/components/Avatar";

type Corridor = { id: string; slug: string; name: string };
type Status = "ok" | "invalid" | "banned" | "taken" | "checking" | null;

export function ProfileForm({ email, corridors, next }: { email: string; corridors: Corridor[]; next: string }) {
  const { t } = useT();
  const router = useRouter();
  const [avatar, setAvatar] = useState(0);
  const [username, setUsername] = useState("");
  const [status, setStatus] = useState<Status>(null);
  const [first, setFirst] = useState("");
  const [last, setLast] = useState("");
  const [corridor, setCorridor] = useState(corridors[0]?.id ?? "");
  const [show, setShow] = useState(true);
  const [terms, setTerms] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!username) return;
    let active = true;
    const id = setTimeout(async () => {
      setStatus("checking");
      const { data } = await createClient().rpc("username_available", { p_username: username });
      if (active) setStatus((data as Status) ?? "invalid");
    }, 350);
    return () => {
      active = false;
      clearTimeout(id);
    };
  }, [username]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const { error } = await createClient().from("profiles").insert({
      username,
      first_name: first.trim(),
      last_name: last.trim(),
      avatar_id: avatar,
      home_corridor_id: corridor || null,
      show_in_ranking: show,
    });
    if (error) {
      setError(error.message);
      setSaving(false);
      return;
    }
    router.replace(next);
    router.refresh();
  }

  const canSubmit = status === "ok" && first.trim() && last.trim() && terms && !saving;
  const statusColor = status === "ok" ? "text-fluido" : status === "checking" ? "text-ink-soft" : "text-cerrado";

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <section className="sticker flex items-center gap-3 rounded-3xl bg-purple p-4 text-white">
        <Avatar id={avatar} size={64} />
        <div className="min-w-0">
          <p className="label opacity-80">{t("ranking.profile.preview")}</p>
          <p className="display truncate text-2xl">@{username || "…"}</p>
          <p className="text-sm">{t("ranking.profile.mascot", { name: AVATARS[avatar][0] })}</p>
        </div>
      </section>

      <fieldset>
        <legend className="label mb-2">{t("ranking.profile.chooseMascot")}</legend>
        <div className="grid grid-cols-5 gap-2">
          {AVATARS.map(([name], i) => (
            <button
              type="button"
              key={i}
              onClick={() => setAvatar(i)}
              aria-label={name}
              aria-pressed={avatar === i}
              className={`flex min-h-14 items-center justify-center rounded-2xl ${avatar === i ? "sticker-sm bg-lime" : "bg-white"}`}
            >
              <Avatar id={i} size={44} />
            </button>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1">
        <span className="label">{t("ranking.profile.username")}</span>
        <div className="sticker-sm flex min-h-12 items-center rounded-2xl bg-white px-3">
          <span className="text-ink-soft">@</span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value.replace(/\s/g, ""))}
            maxLength={20}
            autoCapitalize="none"
            autoComplete="username"
            className="flex-1 bg-transparent px-1 text-base outline-none"
            required
          />
        </div>
        {status && <span className={`text-sm ${statusColor}`}>{t(`ranking.profile.status_${status}`)}</span>}
        <span className="text-xs text-ink-soft">{t("ranking.profile.usernameHelp")}</span>
      </label>

      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">
          <span className="label">{t("ranking.profile.firstName")}</span>
          <input value={first} onChange={(e) => setFirst(e.target.value)} required autoComplete="given-name" className="sticker-sm min-h-12 rounded-2xl bg-white px-3 text-base" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="label">{t("ranking.profile.lastName")}</span>
          <input value={last} onChange={(e) => setLast(e.target.value)} required autoComplete="family-name" className="sticker-sm min-h-12 rounded-2xl bg-white px-3 text-base" />
        </label>
      </div>
      <p className="text-xs text-ink-soft">🔒 {t("ranking.profile.privateNote")}</p>

      <label className="flex flex-col gap-1">
        <span className="label">{t("ranking.profile.email")}</span>
        <input value={email} readOnly className="sticker-sm min-h-12 rounded-2xl bg-line px-3 text-base" />
      </label>

      <label className="flex flex-col gap-1">
        <span className="label">{t("ranking.profile.homeCorridor")}</span>
        <select value={corridor} onChange={(e) => setCorridor(e.target.value)} className="sticker-sm min-h-12 rounded-2xl bg-white px-3 text-base">
          {corridors.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </label>

      <label className="sticker-sm flex min-h-14 items-center gap-3 rounded-2xl bg-white px-3">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} className="size-5" />
        <span>
          {t("ranking.profile.showInRanking")}
          <span className="block text-xs text-ink-soft">{t("ranking.profile.showInRankingSub")}</span>
        </span>
      </label>

      <label className="flex min-h-11 items-start gap-3">
        <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} required className="mt-1 size-5" />
        <span className="text-sm">{t("ranking.profile.terms")}</span>
      </label>

      {error && <p role="alert" className="text-cerrado">{t("ranking.profile.error", { msg: error })}</p>}

      <button disabled={!canSubmit} className="sticker press min-h-12 rounded-full bg-lime px-5 font-bold text-ink disabled:opacity-50">
        {saving ? t("ranking.profile.saving") : t("ranking.profile.submit")}
      </button>
    </form>
  );
}
