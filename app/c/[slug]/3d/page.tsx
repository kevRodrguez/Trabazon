import { notFound } from "next/navigation";
import { getCorridor } from "@/lib/corridor-data";
import { getT } from "@/lib/i18n/server";
import { Corridor3DView } from "@/components/map/Corridor3DView";

export async function generateMetadata({ params }: PageProps<"/c/[slug]/3d">) {
  const { slug } = await params;
  const data = await getCorridor(slug);
  const { t } = await getT();
  return { title: data ? t("map.title", { name: data.corridor.name }) : undefined };
}

export default async function Corridor3DPage({ params }: PageProps<"/c/[slug]/3d">) {
  const { slug } = await params;
  const data = await getCorridor(slug);
  if (!data) notFound();
  return <Corridor3DView corridor={data.corridor} segments={data.segments} />;
}
