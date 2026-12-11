import Link from "next/link";
import { Mascot } from "@/components/Mascot";
import { getT } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col items-center justify-center gap-4 p-6 text-center">
      <Mascot status="sin_datos" size={96} />
      <p className="display text-2xl">{t("common.status.sin_datos")}</p>
      <p className="text-ink-soft">{t("common.error")}</p>
      <Link href="/" className="sticker press flex min-h-12 items-center rounded-2xl bg-lime px-5 font-extrabold">
        {t("common.appName")}
      </Link>
    </main>
  );
}
