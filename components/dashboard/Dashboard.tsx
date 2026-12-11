"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/lib/i18n/client";
import { Mascot } from "@/components/Mascot";
import { LanguageToggle } from "@/components/LanguageToggle";
import { ChorritosButton } from "@/components/ranking/ChorritosButton";
import { useAnonSession } from "@/hooks/useAnonSession";
import { useCorridorLive } from "@/hooks/useCorridorLive";
import { useGeoSegment } from "@/hooks/useGeoSegment";
import type { CorridorInfo, SegmentView } from "@/lib/corridor";
import { STATUS_COLOR, STATUS_RANK, type ReportType } from "@/lib/status";
import { ReportSheet } from "./ReportSheet";
import { SegmentReports } from "./SegmentReports";
import { STATUS_SOFT, minutesSince } from "./ui";

const CorridorMap = dynamic(() => import("@/components/map/CorridorMap").then((m) => m.CorridorMap), {
  ssr: false,
  loading: () => <div className="h-[500px] animate-pulse bg-map" />,
});

type Toast = { kind: "sent"; id: string; text: string } | { kind: "info"; text: string };

export function Dashboard({ corridor, initialSegments, reportSegmentId }: { corridor: CorridorInfo; initialSegments: SegmentView[]; reportSegmentId: string | null }) {
  const { t } = useT();
  const { user } = useAnonSession();
  const { segments, live, pulsing, reportsTick, refetch } = useCorridorLive(corridor.id, initialSegments);
  const geo = useGeoSegment(corridor.id);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(!!reportSegmentId);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(i);
  }, []);

  const segName = useCallback((id: string | null) => segments.find((s) => s.id === id)?.name ?? "", [segments]);

  // Peor tramo actual (empate: el de mayor posición más reciente).
  const worst = useMemo(
    () => segments.reduce<SegmentView | null>((w, s) => (!w || STATUS_RANK[s.status] > STATUS_RANK[w.status] ? s : w), null),
    [segments],
  );
  const lastChange = useMemo(() => segments.reduce((m, s) => Math.max(m, new Date(s.updated_at).getTime()), 0), [segments]);
  const ago = lastChange > 0 ? (() => { const m = minutesSince(new Date(lastChange).toISOString(), now); return m < 1 ? t("common.justNow") : t("common.minutesAgo", { n: m }); })() : null;

  // Lista: tu tramo + el siguiente (sin ubicación: los dos primeros).
  const userIdx = segments.findIndex((s) => s.id === geo.segmentId);
  const start = userIdx >= 0 ? Math.min(userIdx, Math.max(0, segments.length - 2)) : 0;
  const visible = expanded ? segments : segments.slice(start, start + 2);

  function showToast(next: Toast) {
    clearTimeout(toastTimer.current);
    setToast(next);
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }

  function select(id: string) {
    setSelectedId((cur) => (cur === id ? null : id));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openSheet() {
    setSheetError(null);
    setSheetOpen(true);
    if (!geo.segmentId) geo.locate();
  }

  const closeSheet = useCallback(() => setSheetOpen(false), []);

  async function sendReport(type: ReportType, segmentId: string) {
    setSheetError(null);
    const supabase = createClient();
    if (!user) await supabase.auth.signInAnonymously().catch(() => {});
    const onSite = geo.segmentId === segmentId;
    const { data, error } = await supabase
      .from("reports")
      .insert({ segment_id: segmentId, type, lat: geo.lat, lng: geo.lng, on_site: geo.lat != null ? onSite : null, distance_m: onSite ? geo.distanceM : null })
      .select("id")
      .single();
    if (error || !data) {
      setSheetError(error?.message?.includes("RATE_LIMIT") ? t("dashboard.rateLimit") : t("dashboard.sendError"));
      return;
    }
    setSheetOpen(false);
    setSelectedId(segmentId);
    refetch();
    const base = t("dashboard.sent", { type: t(`common.reportType.${type}`), segment: segName(segmentId) });
    showToast({ kind: "sent", id: data.id, text: onSite || geo.lat == null ? base : `${base} · ${t("dashboard.notHere")}` });
  }

  async function undo(id: string) {
    clearTimeout(toastTimer.current);
    setToast(null);
    await createClient().from("reports").delete().eq("id", id);
    refetch();
    showToast({ kind: "info", text: t("dashboard.undone") });
  }

  async function share() {
    const url = `${process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin}/c/${corridor.slug}`;
    const lines = segments.map((s) => `${s.name}: ${t(`common.status.${s.status}`)}`);
    const title = t("dashboard.shareTitle", { corridor: corridor.name });
    const text = `${title}\n${lines.join("\n")}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
    } catch {
      return; // cancelado por el usuario
    }
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      showToast({ kind: "info", text: t("dashboard.shareCopied") });
    } catch {
      window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, "_blank");
    }
  }

  const iconBtn = "flex size-12 items-center justify-center rounded-2xl border-[2.5px] border-ink bg-white shadow-[0_3px_0_#1A1613] press";

  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col gap-3.5 px-4 pt-4 pb-32">
      {corridor.is_sample && (
        <p className="rounded-[14px] border-2 border-dashed border-ink-soft bg-line px-3 py-2 text-center text-[12px] font-bold text-ink-soft">{t("dashboard.sampleBanner")}</p>
      )}

      <header className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="label flex items-center gap-1.5" aria-live="polite">
            <span className={`inline-block size-[9px] rounded-full ${live ? "bg-fluido" : "bg-sin-datos"}`} />
            {live ? t("dashboard.live") : t("dashboard.reconnecting")}
          </div>
          <h1 className="display truncate text-2xl">{corridor.name}</h1>
        </div>
        <div className="flex flex-none items-center gap-2">
          <ChorritosButton slug={corridor.slug} />
          <Link href="/alertas" aria-label={t("dashboard.alerts")} className={iconBtn}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#1A1613" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
          </Link>
          <button type="button" onClick={share} aria-label={t("dashboard.share")} className={iconBtn}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#1A1613" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
              <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
            </svg>
          </button>
        </div>
      </header>
      <div className="flex justify-end"><LanguageToggle /></div>

      <section className="relative overflow-hidden rounded-[28px] border-[2.5px] border-ink bg-ink shadow-[0_5px_0_#000]">
        <CorridorMap slug={corridor.slug} segments={segments} selectedId={selectedId} onSelect={setSelectedId} userSegmentId={geo.segmentId} variant="card" />

        <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          {worst && (
            <div className="flex items-center gap-2 rounded-[18px] border-[2.5px] border-ink px-3 py-2 shadow-[0_3px_0_#000]" style={{ background: STATUS_COLOR[worst.status] }}>
              <Mascot status={worst.status} size={40} title={t(`common.status.${worst.status}`)} />
              <div>
                <div className="label">{t("dashboard.nowLabel")}</div>
                <div className="display text-[22px] leading-[1.05]">{t(`common.status.${worst.status}`)}</div>
                <div className="text-[12px] font-semibold">
                  {worst.status === "sin_datos" ? t("dashboard.noReportsYet") : t("dashboard.where", { segment: worst.name, ago: ago ?? "" })}
                </div>
              </div>
            </div>
          )}
          <div className="flex flex-col items-end gap-1.5">
            {geo.segmentId && (
              <div className="flex items-center gap-1.5 rounded-full border-[2.5px] border-ink bg-white px-2.5 py-1 text-[12px] font-extrabold">
                <span className="inline-block size-2.5 rounded-full bg-blue" />
                {t("dashboard.you", { segment: segName(geo.segmentId) })}
              </div>
            )}
            {corridor.is_sample && <div className="text-[11px] font-bold text-sin-datos">{t("dashboard.sample")}</div>}
          </div>
        </div>

        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
          {selectedId ? (
            <button type="button" onClick={() => setSelectedId(null)} className="press pointer-events-auto h-12 rounded-2xl border-[2.5px] border-ink bg-cream px-3.5 text-sm font-extrabold shadow-[0_3px_0_#000]">
              {t("dashboard.seeAll")}
            </button>
          ) : (
            <div className="rounded-full bg-ink/70 px-2.5 py-1.5 text-[12px] font-semibold text-cream">{t("dashboard.tapHint")}</div>
          )}
          <Link href={`/c/${corridor.slug}/3d`} className="press pointer-events-auto flex h-12 items-center gap-2 rounded-2xl border-[2.5px] border-ink bg-lime px-4 text-[15px] font-extrabold shadow-[0_3px_0_#000]">
            <span aria-hidden>⛰️</span>
            {t("dashboard.expand3d")}
          </Link>
        </div>
      </section>

      {selectedId && <SegmentReports segmentId={selectedId} tick={reportsTick} now={now} />}

      <div className="flex items-center justify-between gap-2">
        <h2 className="display text-xl">{expanded ? t("dashboard.listAll") : t("dashboard.listMine")}</h2>
        <button type="button" onClick={() => setExpanded((e) => !e)} aria-expanded={expanded} className="h-10 rounded-full bg-ink px-3.5 text-[13px] font-extrabold text-cream">
          {expanded ? t("dashboard.seeLess") : t("dashboard.seeMore")}
        </button>
      </div>

      <ul className="flex flex-col gap-2.5">
        {visible.map((s) => {
          const sel = s.id === selectedId;
          const detail = s.top_type
            ? `${t(`common.reportType.${s.top_type}`)} · ${t(s.report_count === 1 ? "dashboard.reportsOne" : "dashboard.reportsMany", { n: s.report_count })}`
            : s.landmark ?? t(`common.statusHint.${s.status}`);
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => select(s.id)}
                aria-pressed={sel}
                aria-label={t("dashboard.viewOnMap", { segment: s.name })}
                className={`flex w-full items-center gap-3 rounded-[22px] border-[2.5px] border-ink py-2 pr-3 pl-2 text-left shadow-[0_3px_0_#1A1613] transition-colors ${sel ? "bg-lime" : "bg-white"} ${pulsing.has(s.id) ? "animate-pulse ring-4 ring-lime" : ""}`}
              >
                <span className="flex size-[52px] flex-none items-center justify-center rounded-2xl" style={{ background: STATUS_SOFT[s.status] }}>
                  <Mascot status={s.status} size={42} title={t(`common.status.${s.status}`)} />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-[15px] font-bold">{s.name}</span>
                    {s.id === geo.segmentId && <span className="flex-none rounded-full bg-blue px-[7px] py-[3px] text-[10px] font-extrabold uppercase text-white">{t("dashboard.youAreHere")}</span>}
                  </span>
                  <span className="truncate text-[13px] text-ink-soft">{detail}</span>
                </span>
                <span className="flex flex-none flex-col items-end gap-1">
                  <span className="rounded-full border-2 border-ink px-2.5 py-1 text-[12px] font-extrabold" style={{ background: STATUS_COLOR[s.status] }}>
                    {t(`common.status.${s.status}`)}
                  </span>
                  {s.top_type && s.status !== "fluido" && <span className="text-[11px] font-bold text-ink-soft">{t(`common.confidence.${s.confidence}`)}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {toast && (
        <div role="status" className="animate-pop fixed inset-x-4 bottom-[108px] z-40 mx-auto flex max-w-[448px] items-center justify-between gap-2 rounded-[20px] border-[2.5px] border-ink bg-fluido py-3 pr-3 pl-4 shadow-[0_4px_0_#1A1613]">
          <span className="text-sm font-bold">{toast.text}</span>
          {toast.kind === "sent" && (
            <button type="button" onClick={() => undo(toast.id)} className="h-11 flex-none rounded-[14px] bg-ink px-4 text-sm font-bold text-cream">
              {t("dashboard.undo")}
            </button>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={openSheet}
        className="fixed inset-x-4 bottom-[max(20px,env(safe-area-inset-bottom))] z-30 mx-auto flex h-[72px] max-w-[448px] items-center justify-center gap-3 rounded-3xl bg-ink text-[22px] text-cream shadow-[0_5px_0_#FF6B2C] display active:translate-y-[3px]"
      >
        <span aria-hidden>📣</span>
        {t("dashboard.report")}
      </button>

      {sheetOpen && (
        <ReportSheet
          segments={segments}
          userSegmentId={geo.segmentId}
          locating={geo.locating}
          highlightId={reportSegmentId}
          error={sheetError}
          onClose={closeSheet}
          onPick={sendReport}
        />
      )}
    </main>
  );
}
