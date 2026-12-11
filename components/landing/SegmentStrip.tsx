"use client";
import { useEffect, useState } from "react";
import { Mascot } from "@/components/Mascot";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/lib/i18n/client";
import { STATUS_COLOR, type SegmentStatus } from "@/lib/status";

export type StripSegment = { id: string; position: number; name: string; status: SegmentStatus };

/** Franja de tramos con estado en vivo (postgres_changes sobre segment_state). */
export function SegmentStrip({ initial, variant = "card" }: { initial: StripSegment[]; variant?: "card" | "big" }) {
  const { t } = useT();
  const [segs, setSegs] = useState(initial);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    const ids = new Set(initial.map((s) => s.id));
    const channel = supabase
      .channel(`landing-strip-${variant}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "segment_state" }, (payload) => {
        const row = payload.new as { segment_id?: string; status?: SegmentStatus };
        if (!row.segment_id || !row.status || !ids.has(row.segment_id)) return;
        setSegs((prev) => prev.map((s) => (s.id === row.segment_id ? { ...s, status: row.status! } : s)));
      })
      .subscribe((s) => setConnected(s === "SUBSCRIBED"));
    return () => {
      supabase.removeChannel(channel);
    };
  }, [initial, variant]);

  const big = variant === "big";
  return (
    <div className="flex flex-col gap-3" aria-live="polite">
      <span className="sr-only">{connected ? t("landing.demo.live") : t("landing.demo.connecting")}</span>
      {segs.map((s) => (
        <div
          key={s.id}
          className={`flex items-center gap-3 border-[2.5px] ${big ? "rounded-3xl p-2 pr-5" : "rounded-[20px] p-1.5 pr-3.5"} ${s.status === "cerrado" ? "text-white" : "text-ink"}`}
          style={{ background: STATUS_COLOR[s.status], borderColor: big ? "#1A1613" : "#F7F1E3", transition: "background 400ms" }}
        >
          <div className="flex rounded-[14px] bg-cream p-1">
            <Mascot status={s.status} size={big ? 72 : 40} title={t(`common.status.${s.status}`)} />
          </div>
          <span className={`flex-1 font-extrabold ${big ? "text-xl sm:text-3xl" : "text-base"}`}>{s.name}</span>
          <span className={`font-extrabold ${big ? "text-lg sm:text-3xl" : "text-[15px]"}`}>{t(`common.status.${s.status}`)}</span>
        </div>
      ))}
      {segs.length === 0 && <p className="text-center font-bold">{t("landing.demo.empty")}</p>}
    </div>
  );
}
