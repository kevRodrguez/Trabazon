import Link from "next/link";
import { Mascot } from "@/components/Mascot";
import { getT } from "@/lib/i18n/server";

// Provisional: la landing completa la construye la sesión "landing" (docs/PLAN.md › Nombre y landing page)
export default async function Home() {
  const { t } = await getT();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 p-6 text-center">
      <Mascot status="fluido" size={96} className="animate-bob" />
      <h1 className="display text-6xl">{t("common.appName")}</h1>
      <p className="text-lg">{t("common.tagline")}</p>
      <Link href="/c/los-chorros" className="sticker press rounded-full bg-purple px-6 py-4 text-white">
        Los Chorros →
      </Link>
    </main>
  );
}
