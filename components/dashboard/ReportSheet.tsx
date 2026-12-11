"use client";
import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n/client";
import { REPORT_TYPES, STATUS_COLOR, TYPE_EMOJI, type ReportType } from "@/lib/status";
import type { SegmentView } from "@/lib/corridor";
import { TYPE_BG } from "./ui";

const SAFETY_KEY = "trabazon.safetyAck";

type Props = {
  segments: SegmentView[];
  userSegmentId: string | null;
  locating: boolean;
  highlightId: string | null;
  error: string | null;
  onClose: () => void;
  onPick: (type: ReportType, segmentId: string) => void;
};

/** Hoja inferior: 6 tipos (2x3) → tramo. El insert ocurre al tocar el tramo, sin confirmar. */
export function ReportSheet({ segments, userSegmentId, locating, highlightId, error, onClose, onPick }: Props) {
  const { t } = useT();
  const [type, setType] = useState<ReportType | null>(null);
  const [needsAck, setNeedsAck] = useState(false);

  useEffect(() => {
    try {
      setNeedsAck(localStorage.getItem(SAFETY_KEY) !== "1");
    } catch {
      setNeedsAck(false);
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function ack() {
    try { localStorage.setItem(SAFETY_KEY, "1"); } catch {}
    setNeedsAck(false);
  }

  // Tu tramo primero, luego el resaltado (?report=), luego el orden normal.
  const ordered = [...segments].sort((a, b) => {
    const score = (s: SegmentView) => (s.id === userSegmentId ? 2 : s.id === highlightId ? 1 : 0);
    return score(b) - score(a) || a.position - b.position;
  });

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={type ? t("dashboard.whichSegment") : t("dashboard.whatDidYouSee")}>
      <button type="button" aria-label={t("dashboard.close")} onClick={onClose} className="flex-1 bg-ink/55" />
      <div className="animate-pop mx-auto flex max-h-[85dvh] w-full max-w-[480px] flex-col gap-3.5 overflow-y-auto rounded-t-[32px] border-t-[2.5px] border-ink bg-cream px-4 pt-[18px] pb-[max(24px,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {type && (
              <button type="button" onClick={() => setType(null)} aria-label={t("dashboard.back")} className="flex size-11 items-center justify-center rounded-[14px] border-[2.5px] border-ink bg-white text-xl">
                ←
              </button>
            )}
            <h2 className="display text-[28px]">{type ? t("dashboard.whichSegment") : t("dashboard.whatDidYouSee")}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label={t("dashboard.close")} className="flex size-11 items-center justify-center rounded-[14px] border-[2.5px] border-ink bg-white text-xl">
            ✕
          </button>
        </div>

        <div className="flex items-center gap-2 rounded-[14px] border-2 border-ink bg-lento px-3 py-2 text-[13px] font-semibold">
          <span className="flex-1">{t("dashboard.safety")}</span>
          {needsAck && (
            <button type="button" onClick={ack} className="min-h-11 rounded-xl bg-ink px-3 font-extrabold text-cream">
              {t("dashboard.safetyOk")}
            </button>
          )}
        </div>

        {error && <p role="alert" className="rounded-[14px] border-2 border-ink bg-white px-3 py-2 text-[13px]">{error}</p>}

        {!type && (
          <div className={`grid grid-cols-2 gap-2.5 ${needsAck ? "pointer-events-none opacity-40" : ""}`}>
            {REPORT_TYPES.map((rt) => (
              <button
                key={rt}
                type="button"
                onClick={() => setType(rt)}
                className="sticker press flex h-24 flex-col items-center justify-center gap-1.5 rounded-[22px] text-base font-extrabold text-ink"
                style={{ background: TYPE_BG[rt] }}
              >
                <span className="text-3xl" aria-hidden>{TYPE_EMOJI[rt]}</span>
                {t(`common.reportType.${rt}`)}
              </button>
            ))}
          </div>
        )}

        {type && (
          <div className="flex flex-col gap-2">
            {locating && <p className="text-[13px] text-ink-soft">{t("dashboard.locating")}</p>}
            {ordered.map((s) => {
              const here = s.id === userSegmentId;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onPick(type, s.id)}
                  className={`sticker-sm press flex min-h-14 items-center gap-3 rounded-[18px] px-3.5 text-left ${s.id === highlightId ? "bg-lime" : "bg-white"}`}
                >
                  <span className="flex size-8 flex-none items-center justify-center rounded-[10px] border-2 border-ink text-sm font-extrabold" style={{ background: STATUS_COLOR[s.status] }}>
                    {s.position}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="text-base font-bold">{s.name}</span>
                    <span className="text-[12px] text-ink-soft">{t(`common.status.${s.status}`)}</span>
                  </span>
                  {here ? (
                    <span className="label flex-none rounded-full bg-blue px-2 py-1 text-white">{t("dashboard.youAreHere")}</span>
                  ) : (
                    <span className="flex-none rounded-full border-[1.5px] border-dashed border-ink-soft bg-line px-2 py-1 text-[11px] font-bold text-[#3A332C]">{t("dashboard.notHere")}</span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
