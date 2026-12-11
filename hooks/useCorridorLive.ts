"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { SegmentView } from "@/lib/corridor";

type StateRow = Pick<SegmentView, "status" | "confidence" | "top_type" | "report_count" | "updated_at"> & { segment_id: string };

/** Estado en vivo del corredor: Realtime (segment_state + reports) con respaldo de polling cada 5 s. */
export function useCorridorLive(corridorId: string, initial: SegmentView[]) {
  const [segments, setSegments] = useState<SegmentView[]>(initial);
  const [live, setLive] = useState(false);
  const [pulsing, setPulsing] = useState<Set<string>>(new Set());
  /** Sube cada vez que llega un reporte nuevo (para refrescar listas de reportes). */
  const [reportsTick, setReportsTick] = useState(0);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const ids = initial.map((s) => s.id);
  const idsKey = ids.join(",");

  const pulse = useCallback((id: string) => {
    setPulsing((p) => new Set(p).add(id));
    clearTimeout(timers.current.get(id));
    timers.current.set(
      id,
      setTimeout(() => setPulsing((p) => { const n = new Set(p); n.delete(id); return n; }), 2000),
    );
  }, []);

  const applyRow = useCallback((row: StateRow, withPulse: boolean) => {
    setSegments((prev) =>
      prev.map((s) => {
        if (s.id !== row.segment_id) return s;
        const changed = s.status !== row.status || s.report_count !== row.report_count || s.updated_at !== row.updated_at;
        if (changed && withPulse) pulse(s.id);
        return changed ? { ...s, status: row.status, confidence: row.confidence, top_type: row.top_type, report_count: row.report_count, updated_at: row.updated_at } : s;
      }),
    );
  }, [pulse]);

  const refetch = useCallback(async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("segment_state")
      .select("segment_id, status, confidence, top_type, report_count, updated_at")
      .in("segment_id", idsKey.split(","));
    (data ?? []).forEach((r) => applyRow(r as StateRow, true));
  }, [idsKey, applyRow]);

  useEffect(() => {
    if (!idsKey) return;
    const supabase = createClient();
    const filter = `segment_id=in.(${idsKey})`;
    const channel = supabase
      .channel(`corridor-${corridorId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "segment_state", filter }, (payload) => {
        if (payload.new && "segment_id" in payload.new) applyRow(payload.new as StateRow, true);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "reports", filter }, (payload) => {
        const sid = (payload.new as { segment_id?: string }).segment_id;
        if (sid) pulse(sid);
        setReportsTick((n) => n + 1);
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "reports" }, () => setReportsTick((n) => n + 1))
      .subscribe((status) => setLive(status === "SUBSCRIBED"));
    return () => {
      supabase.removeChannel(channel);
    };
  }, [corridorId, idsKey, applyRow, pulse]);

  // Respaldo: si el canal no está SUBSCRIBED, consulta cada 5 s.
  useEffect(() => {
    if (live) return;
    const t = setInterval(() => {
      refetch();
      setReportsTick((n) => n + 1);
    }, 5000);
    return () => clearInterval(t);
  }, [live, refetch]);

  useEffect(() => {
    const map = timers.current;
    return () => map.forEach((t) => clearTimeout(t));
  }, []);

  return { segments, live, pulsing, reportsTick, refetch };
}
