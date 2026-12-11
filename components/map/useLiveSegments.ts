"use client";
// Estado en vivo de los tramos: escucha postgres_changes de segment_state.
import { useEffect, useState } from "react";
import type { SegmentView } from "@/lib/corridor";
import { createClient } from "@/lib/supabase/client";

export function useLiveSegments(initial: SegmentView[]): SegmentView[] {
  const [segments, setSegments] = useState(initial);

  useEffect(() => {
    const supabase = createClient();
    const ids = new Set(initial.map((s) => s.id));
    const channel = supabase
      .channel(`map-segment-state-${initial[0]?.id ?? "x"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "segment_state" }, (payload) => {
        const row = payload.new as Partial<SegmentView> & { segment_id?: string };
        if (!row?.segment_id || !ids.has(row.segment_id)) return;
        setSegments((prev) =>
          prev.map((s) =>
            s.id === row.segment_id
              ? {
                  ...s,
                  status: row.status ?? s.status,
                  confidence: row.confidence ?? s.confidence,
                  top_type: row.top_type ?? null,
                  report_count: row.report_count ?? s.report_count,
                  updated_at: row.updated_at ?? s.updated_at,
                }
              : s,
          ),
        );
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [initial]);

  return segments;
}
