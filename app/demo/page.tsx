import type { Metadata } from "next";
import { Mascot } from "@/components/Mascot";
import { DemoQr } from "@/components/landing/DemoQr";
import { SegmentStrip } from "@/components/landing/SegmentStrip";
import { getCorridor } from "@/lib/corridor-data";
import { getT } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";
const URL_QR = "https://trabazon.lat/c/los-chorros";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("landing.demo.title") };
}

export default async function DemoPage() {
  const { t } = await getT();
  const data = await getCorridor("los-chorros");
  const segments = (data?.segments ?? []).map((s) => ({ id: s.id, position: s.position, name: s.name, status: s.status }));
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[1400px] flex-col gap-8 p-8 lg:p-12">
      <header className="flex items-center gap-5">
        <Mascot status="detenido" size={96} className="animate-bob" title="" />
        <div>
          <h1 className="display text-[clamp(56px,9vw,128px)]">{t("landing.demo.title")}</h1>
          <p className="mt-1 text-[clamp(20px,2.5vw,36px)] font-extrabold">{t("common.tagline")}</p>
        </div>
      </header>
      <div className="grid flex-1 items-center gap-10 [grid-template-columns:repeat(auto-fit,minmax(min(420px,100%),1fr))]">
        <section className="flex flex-col gap-4">
          <h2 className="display text-4xl">{t("landing.demo.subtitle")}</h2>
          <SegmentStrip initial={segments} variant="big" />
        </section>
        <section className="flex flex-col items-center gap-5">
          <DemoQr url={URL_QR} />
          <p className="display text-center text-3xl">{t("landing.demo.scan")}</p>
          <p className="text-xl font-bold">trabazon.lat/c/los-chorros</p>
        </section>
      </div>
    </main>
  );
}
