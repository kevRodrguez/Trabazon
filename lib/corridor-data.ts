// Carga de un corredor en el servidor (compartido por tablero, 3D y ranking).
import { createClient } from "@/lib/supabase/server";
import type { CorridorInfo, SegmentView } from "@/lib/corridor";

export async function getCorridor(slug: string): Promise<{ corridor: CorridorInfo; segments: SegmentView[] } | null> {
  const supabase = await createClient();
  const { data: c } = await supabase
    .from("corridors")
    .select("id, slug, name, description, is_sample, regions(name, country, timezone)")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (!c) return null;
  const { data: segs } = await supabase
    .from("segments")
    .select("id, position, name, landmark, segment_state(status, confidence, top_type, report_count, updated_at)")
    .eq("corridor_id", c.id)
    .order("position");
  const region = c.regions as unknown as CorridorInfo["region"];
  return {
    corridor: { id: c.id, slug: c.slug, name: c.name, description: c.description, is_sample: c.is_sample, region },
    segments: (segs ?? []).map((s) => {
      const st = (Array.isArray(s.segment_state) ? s.segment_state[0] : s.segment_state) as Partial<SegmentView> | null;
      return {
        id: s.id,
        position: s.position,
        name: s.name,
        landmark: s.landmark,
        status: st?.status ?? "sin_datos",
        confidence: st?.confidence ?? "reportado",
        top_type: st?.top_type ?? null,
        report_count: st?.report_count ?? 0,
        updated_at: st?.updated_at ?? new Date(0).toISOString(),
      };
    }),
  };
}
