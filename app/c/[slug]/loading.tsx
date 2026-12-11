import { Mascot } from "@/components/Mascot";
import { getT } from "@/lib/i18n/server";

export default async function Loading() {
  const { t } = await getT();
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col gap-4 p-4">
      <div className="h-12 w-40 animate-pulse rounded-2xl bg-line" />
      <div className="flex h-[500px] items-center justify-center rounded-[28px] border-[2.5px] border-ink bg-map">
        <Mascot status="sin_datos" size={64} className="animate-bob" />
      </div>
      <p className="text-center text-ink-soft">{t("common.loading")}</p>
    </main>
  );
}
