"use client";
// Vista 3D a pantalla completa (/c/[slug]/3d): mapa, chips de tramos y hoja inferior.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import type { CorridorInfo, SegmentView } from "@/lib/corridor";
import { STATUS_COLOR, TYPE_EMOJI } from "@/lib/status";
import { Mascot } from "@/components/Mascot";
import { useT } from "@/lib/i18n/client";
import { useLiveSegments } from "./useLiveSegments";

const CorridorMap = dynamic(() => import("./CorridorMap").then((m) => m.CorridorMap), {
  ssr: false,
  loading: () => <div className="h-dvh bg-map" />,
});

export function Corridor3DView({ corridor, segments: initial }: { corridor: CorridorInfo; segments: SegmentView[] }) {
  const { t } = useT();
  const segments = useLiveSegments(initial);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const cur = segments.find((s) => s.id === selectedId) ?? null;

  return (
    <main className="relative h-dvh overflow-hidden bg-map">
      <CorridorMap slug={corridor.slug} segments={segments} selectedId={selectedId} onSelect={setSelectedId} variant="full" />

      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2 p-3">
        <Link href={`/c/${corridor.slug}`} className="sticker-sm press pointer-events-auto grid min-h-11 min-w-11 place-items-center rounded-full bg-cream px-3 text-sm font-bold text-ink" aria-label={t("map.back")}>
          ←
        </Link>
        <div className="sticker-sm pointer-events-auto rounded-full bg-cream px-4 py-2">
          <h1 className="text-sm font-black leading-tight text-ink">{t("map.title", { name: corridor.name })}</h1>
          {corridor.is_sample && <p className="text-[11px] font-semibold text-ink-soft">{t("map.sample")}</p>}
        </div>
      </header>

      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {segments.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSelectedId(selectedId === s.id ? null : s.id)}
              className="sticker-sm press flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-black text-ink"
              style={{ background: s.id === selectedId ? "#C8F23C" : "#F7F1E3" }}
              aria-pressed={s.id === selectedId}
            >
              <span className="h-3 w-3 rounded-full border-2 border-ink" style={{ background: STATUS_COLOR[s.status] }} />
              {t("common.segmentShort", { n: s.position })}
            </button>
          ))}
        </div>

        <section className="sticker rounded-3xl bg-cream p-4">
          {cur ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <Mascot status={cur.status} size={56} title={t(`common.status.${cur.status}`)} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold uppercase text-ink-soft">{t("common.segment", { n: cur.position })}</p>
                  <h2 className="truncate text-lg font-black text-ink">{cur.name}</h2>
                  {cur.landmark && <p className="truncate text-xs text-ink-soft">{cur.landmark}</p>}
                </div>
                <span className="rounded-full border-2 border-ink px-3 py-1 text-xs font-black text-ink" style={{ background: STATUS_COLOR[cur.status] }}>
                  {t(`common.status.${cur.status}`)}
                </span>
              </div>
              <p className="text-sm text-ink">
                {cur.report_count > 0 ? (
                  <>
                    {cur.top_type ? `${TYPE_EMOJI[cur.top_type]} ` : ""}
                    {t("map.reports", { n: cur.report_count })} · {t(`common.statusHint.${cur.status}`)}
                  </>
                ) : (
                  t("map.noReports")
                )}
              </p>
              <Link
                href={`/c/${corridor.slug}?report=${cur.id}`}
                className="sticker-sm press grid min-h-12 place-items-center rounded-2xl bg-purple px-4 text-base font-black text-white"
              >
                {t("map.reportHere")}
              </Link>
            </div>
          ) : (
            <p className="text-sm font-semibold text-ink">{t("map.pickSegment")}</p>
          )}
        </section>
      </div>
    </main>
  );
}
