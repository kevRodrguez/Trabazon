import { createClient } from "@/lib/supabase/server";
import { worstStatus, type SegmentStatus } from "@/lib/status";

export type CityCorridor = {
  slug: string;
  name: string;
  isSample: boolean;
  city: string;
  country: string;
  worst: SegmentStatus;
  segmentCount: number;
};

/** Corredores activos con su peor estado actual. */
export async function getCityCorridors(): Promise<CityCorridor[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("corridors")
    .select("slug, name, is_sample, regions(name, country), segments(segment_state(status))")
    .eq("is_active", true)
    .order("is_sample")
    .order("name");
  return (data ?? []).map((c) => {
    const region = c.regions as unknown as { name: string; country: string } | null;
    const segs = (c.segments ?? []) as unknown as { segment_state: { status: SegmentStatus } | { status: SegmentStatus }[] | null }[];
    const statuses = segs.map((s) => (Array.isArray(s.segment_state) ? s.segment_state[0]?.status : s.segment_state?.status) ?? "sin_datos");
    return {
      slug: c.slug,
      name: c.name,
      isSample: c.is_sample,
      city: region?.name ?? "",
      country: region?.country ?? "",
      worst: worstStatus(statuses),
      segmentCount: segs.length,
    };
  });
}
