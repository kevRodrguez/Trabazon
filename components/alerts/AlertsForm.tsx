"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Mascot } from "@/components/Mascot";
import { useAnonSession } from "@/hooks/useAnonSession";
import { useT } from "@/lib/i18n/client";
import { createClient } from "@/lib/supabase/client";
import { REPORT_TYPES, type ReportType } from "@/lib/status";

export type CorridorOption = { id: string; slug: string; name: string; segments: { id: string; position: number; name: string }[] };

type Sub = {
  id: string; corridor_id: string; segment_ids: string[] | null; types: ReportType[];
  days_of_week: number[]; start_time: string; end_time: string; active: boolean; email: string;
};

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const TYPE_COLOR: Record<ReportType, string> = {
  accidente: "#FF6B2C", trafico: "#FFC53D", deslave: "#C98A55", obra: "#5B9BFF", cierre: "#FF3B4E", despejado: "#2BC46B",
};
const hhmm = (s: string) => s.slice(0, 5);

export function AlertsForm({ corridors, initialCorridorId }: { corridors: CorridorOption[]; initialCorridorId: string }) {
  const { t } = useT();
  const { user, ready } = useAnonSession();
  const [email, setEmail] = useState("");
  const [corridorId, setCorridorId] = useState(initialCorridorId);
  const [segIds, setSegIds] = useState<string[]>([]); // vacío = todos
  const [types, setTypes] = useState<ReportType[]>(["accidente", "deslave", "cierre"]);
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [start, setStart] = useState("05:30");
  const [end, setEnd] = useState("08:30");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [subs, setSubs] = useState<Sub[]>([]);

  const corridor = corridors.find((c) => c.id === corridorId);

  const load = useCallback(async () => {
    if (!user) return;
    const { data } = await createClient()
      .from("alert_subscriptions")
      .select("id, corridor_id, segment_ids, types, days_of_week, start_time, end_time, active, email")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setSubs((data ?? []) as Sub[]);
  }, [user]);

  useEffect(() => { void load(); }, [load]);

  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setMsg({ ok: false, text: t("alerts.invalidEmail") });
    if (!days.length) return setMsg({ ok: false, text: t("alerts.needDay") });
    if (!types.length) return setMsg({ ok: false, text: t("alerts.needType") });
    if (!user || !corridorId) return;
    setSaving(true);
    const { error } = await createClient().from("alert_subscriptions").insert({
      user_id: user.id, email: email.trim(), corridor_id: corridorId,
      segment_ids: segIds.length ? segIds : null, types, days_of_week: days,
      start_time: start, end_time: end,
    });
    setSaving(false);
    if (error) return setMsg({ ok: false, text: t("common.error") });
    setMsg({ ok: true, text: t("alerts.saved") });
    void load();
  }

  async function setActive(id: string, active: boolean) {
    await createClient().from("alert_subscriptions").update({ active }).eq("id", id);
    void load();
  }
  async function remove(id: string) {
    await createClient().from("alert_subscriptions").delete().eq("id", id);
    void load();
  }

  const chip = (on: boolean, color = "#1A1613", fg = "#C8F23C") => ({
    background: on ? color : "#FFFFFF",
    color: on ? (color === "#1A1613" ? fg : "#1A1613") : "#1A1613",
  });
  const label = "text-[13px] font-semibold uppercase tracking-wide text-ink-soft";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-2.5">
        <Link href={corridor ? `/c/${corridor.slug}` : "/"} aria-label={t("alerts.back")} className="sticker-sm flex size-12 flex-none items-center justify-center rounded-2xl bg-white">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1A1613" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </Link>
        <span className="text-sm font-semibold">{t("alerts.back")}</span>
      </div>

      <div className="sticker-lg flex items-center gap-3 rounded-[28px] bg-lime px-[18px] py-4">
        <Mascot status="detenido" size={72} title={t("common.status.detenido")} />
        <div>
          <h1 className="display text-[32px]">{t("alerts.title")}</h1>
          <p className="mt-1 text-sm">{t("alerts.intro")}</p>
        </div>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-5">
        <label className="flex flex-col gap-1.5">
          <span className={label}>{t("alerts.email")}</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("alerts.emailPlaceholder")}
            className="h-14 rounded-[18px] border-[2.5px] border-ink bg-white px-4 text-base" />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className={label}>{t("alerts.corridor")}</span>
          <select value={corridorId} onChange={(e) => { setCorridorId(e.target.value); setSegIds([]); }}
            className="h-14 rounded-[18px] border-[2.5px] border-ink bg-white px-4 text-base">
            {corridors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>

        <div className="flex flex-col gap-2">
          <span className={label}>{t("alerts.segments")}</span>
          <div className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={segIds.length === 0} onClick={() => setSegIds([])}
              className="sticker-sm min-h-11 rounded-full px-4 text-sm font-semibold" style={chip(segIds.length === 0)}>{t("alerts.all")}</button>
            {corridor?.segments.map((s) => (
              <button key={s.id} type="button" aria-pressed={segIds.includes(s.id)} onClick={() => setSegIds(toggle(segIds, s.id))}
                className="sticker-sm min-h-11 rounded-full px-4 text-sm font-semibold" style={chip(segIds.includes(s.id))}>
                {t("common.segmentShort", { n: s.position })}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className={label}>{t("alerts.types")}</span>
          <div className="flex flex-wrap gap-2">
            {REPORT_TYPES.map((k) => (
              <button key={k} type="button" aria-pressed={types.includes(k)} onClick={() => setTypes(toggle(types, k))}
                className="sticker-sm min-h-11 rounded-full px-4 text-sm font-semibold" style={chip(types.includes(k), TYPE_COLOR[k])}>
                {t(`common.reportType.${k}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className={label}>{t("alerts.days")}</span>
          <div className="grid grid-cols-7 gap-1.5">
            {DAY_ORDER.map((d) => (
              <button key={d} type="button" aria-pressed={days.includes(d)} aria-label={t(`alerts.full.${d}`)} onClick={() => setDays(toggle(days, d))}
                className="sticker-sm h-12 rounded-2xl text-base font-bold" style={chip(days.includes(d))}>
                {t(`alerts.short.${d}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className={label}>{t("alerts.schedule")}</span>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="flex flex-col gap-1 text-xs text-ink-soft">{t("alerts.from")}
              <input type="time" required value={start} onChange={(e) => setStart(e.target.value)} className="h-14 rounded-[18px] border-[2.5px] border-ink bg-white px-4 text-base text-ink" />
            </label>
            <label className="flex flex-col gap-1 text-xs text-ink-soft">{t("alerts.to")}
              <input type="time" required value={end} onChange={(e) => setEnd(e.target.value)} className="h-14 rounded-[18px] border-[2.5px] border-ink bg-white px-4 text-base text-ink" />
            </label>
          </div>
        </div>

        <button type="submit" disabled={saving || !ready} className="sticker press h-14 rounded-full bg-ink text-lg font-bold text-lime disabled:opacity-60">
          {saving ? t("alerts.saving") : t("alerts.submit")}
        </button>
        {msg && <p role="status" className={`text-center text-sm font-semibold ${msg.ok ? "text-ink" : "text-cerrado"}`}>{msg.text}</p>}
        <p className="text-center text-xs text-ink-soft">{t("alerts.footnote")}</p>
      </form>

      <section className="flex flex-col gap-3">
        <h2 className="display text-2xl">{t("alerts.mine")}</h2>
        {subs.length === 0 && <p className="text-sm text-ink-soft">{t("alerts.empty")}</p>}
        {subs.map((s) => {
          const c = corridors.find((x) => x.id === s.corridor_id);
          const segs = s.segment_ids?.length
            ? s.segment_ids.map((id) => c?.segments.find((x) => x.id === id)).filter(Boolean).map((x) => t("common.segmentShort", { n: x!.position })).join(" ")
            : t("alerts.allSegments");
          return (
            <div key={s.id} className="sticker rounded-3xl bg-white p-4" style={{ opacity: s.active ? 1 : 0.65 }}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-bold">{c?.name} · {segs}</p>
                  <p className="truncate text-sm text-ink-soft">{s.email}</p>
                </div>
                <span className="sticker-sm rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: s.active ? "#C8F23C" : "#CFC8BA" }}>
                  {s.active ? t("alerts.activeLabel") : t("alerts.paused")}
                </span>
              </div>
              <p className="mt-2 text-sm">
                {[...s.days_of_week].sort((a, b) => DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b)).map((d) => t(`alerts.short.${d}`)).join(" ")} · {hhmm(s.start_time)}–{hhmm(s.end_time)}
              </p>
              <p className="mt-1 text-sm text-ink-soft">{s.types.map((k) => t(`common.reportType.${k}`)).join(", ")}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => setActive(s.id, !s.active)} className="sticker-sm min-h-11 flex-1 rounded-full bg-white text-sm font-semibold">
                  {s.active ? t("alerts.pause") : t("alerts.resume")}
                </button>
                <button type="button" onClick={() => remove(s.id)} className="sticker-sm min-h-11 flex-1 rounded-full bg-white text-sm font-semibold text-cerrado">{t("alerts.delete")}</button>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
}
