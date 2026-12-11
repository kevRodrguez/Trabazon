import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getCorridor } from "@/lib/corridor-data";
import { Dashboard } from "@/components/dashboard/Dashboard";

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCorridor(slug);
  return { title: data?.corridor.name ?? slug };
}

export default async function CorridorPage({ params, searchParams }: PageProps<"/c/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const data = await getCorridor(slug);
  if (!data) notFound();
  const report = typeof sp.report === "string" ? sp.report : null;
  return <Dashboard corridor={data.corridor} initialSegments={data.segments} reportSegmentId={report} />;
}
