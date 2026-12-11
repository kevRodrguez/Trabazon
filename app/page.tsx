import type { Metadata } from "next";
import { Cities, Faces, Footer, Header, Hero, How, RankStories } from "@/components/landing/Sections";
import { About, Previews } from "@/components/landing/Explainer";
import { getCityCorridors } from "@/components/landing/data";
import { getCorridor } from "@/lib/corridor-data";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t, locale } = await getT();
  const title = t("landing.meta.ogTitle");
  return {
    title: { absolute: t("landing.meta.title") },
    description: t("landing.meta.description"),
    alternates: { canonical: "/" },
    openGraph: { title, description: t("landing.meta.description"), url: "/", siteName: t("common.appName"), type: "website", locale: t("landing.meta.ogLocale") },
    twitter: { card: "summary", title, description: t("landing.meta.description") },
    other: { "content-language": locale },
  };
}

export default async function Home() {
  const [cities, chorros] = await Promise.all([getCityCorridors(), getCorridor("los-chorros")]);
  const segments = (chorros?.segments ?? []).map((s) => ({ id: s.id, position: s.position, name: s.name, status: s.status }));
  return (
    <div className="overflow-x-hidden">
      <Header />
      <Hero segments={segments} hasChorros={!!chorros} />
      {chorros && <About segments={segments} />}
      <How />
      {chorros && <Previews segments={segments} />}
      <Faces />
      <RankStories />
      <Cities cities={cities} />
      <Footer />
    </div>
  );
}
