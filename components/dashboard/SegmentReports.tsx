"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useT } from "@/lib/i18n/client";
import { TYPE_EMOJI, type ReportType } from "@/lib/status";
import { minutesSince } from "./ui";

type Row = { id: string; type: ReportType; created_at: string };

/** Reportes vigentes de un tramo con "¿Sigue ahí?" (upsert en report_votes). */
export function SegmentReports({ segmentId, tick, now }: { segmentId: string; tick: number; now: number }) {
  const { t } = useT();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [voted, setVoted] = useState<Set<string>>(new Set());

  useEffect(() => {
    let active = true;
    createClient()
      .from("reports")
      .select("id, type, created_at")
      .eq("segment_id", segmentId)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(10)
      .then(({ data }) => { if (active) setRows((data ?? []) as Row[]); });
    return () => { active = false; };
  }, [segmentId, tick]);

  async function vote(id: string) {
    setVoted((v) => new Set(v).add(id));
    const { error } = await createClient()
      .from("report_votes")
      .upsert({ report_id: id, still_there: true }, { onConflict: "report_id,user_id" });
    if (error) setVoted((v) => { const n = new Set(v); n.delete(id); return n; });
  }

  if (rows === null) return <div className="h-16 animate-pulse rounded-[22px] bg-line" />;

  return (
    <section className="sticker-sm flex flex-col gap-2 rounded-[22px] bg-white p-3" aria-live="polite">
      <p className="label text-ink-soft">{t("dashboard.activeReports")}</p>
      {rows.length === 0 && <p className="text-[13px] text-ink-soft">{t("dashboard.noActiveReports")}</p>}
      {rows.map((r) => {
        const m = minutesSince(r.created_at, now);
        return (
          <div key={r.id} className="flex items-center gap-3">
            <span className="text-2xl" aria-hidden>{TYPE_EMOJI[r.type]}</span>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="font-bold">{t(`common.reportType.${r.type}`)}</span>
              <span className="text-[12px] text-ink-soft">{m < 1 ? t("common.justNow") : t("common.minutesAgo", { n: m })}</span>
            </div>
            <button
              type="button"
              disabled={voted.has(r.id)}
              onClick={() => vote(r.id)}
              className={`press min-h-11 rounded-2xl border-[2.5px] border-ink px-3 text-[13px] font-extrabold ${voted.has(r.id) ? "bg-fluido" : "bg-lime shadow-[0_3px_0_#1A1613]"}`}
            >
              {voted.has(r.id) ? t("dashboard.thanksVote") : t("dashboard.stillThere")}
            </button>
          </div>
        );
      })}
    </section>
  );
}
