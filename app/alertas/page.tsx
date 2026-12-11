import { createClient } from "@/lib/supabase/server";
import { AlertsForm, type CorridorOption } from "@/components/alerts/AlertsForm";

export default async function AlertasPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("corridors")
    .select("id, slug, name, segments(id, position, name)")
    .eq("is_active", true)
    .order("name");
  const corridors: CorridorOption[] = (data ?? []).map((k) => ({
    id: k.id,
    slug: k.slug,
    name: k.name,
    segments: [...(k.segments ?? [])].sort((a, b) => a.position - b.position),
  }));
  const initial = corridors.find((k) => k.slug === c)?.id ?? corridors.find((k) => k.slug === "los-chorros")?.id ?? corridors[0]?.id ?? "";
  return (
    <main className="mx-auto min-h-dvh w-full max-w-[480px] px-4 pb-10 pt-4">
      <AlertsForm corridors={corridors} initialCorridorId={initial} />
    </main>
  );
}
