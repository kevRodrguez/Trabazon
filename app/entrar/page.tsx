import { getT } from "@/lib/i18n/server";
import { EnterForm } from "@/components/ranking/EnterForm";

export default async function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  const sp = await searchParams;
  const next = typeof sp.next === "string" && sp.next.startsWith("/") ? sp.next : "/";
  const { t } = await getT();
  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col justify-center gap-4 px-4 py-8">
      <h1 className="display text-4xl">{t("ranking.login.title")}</h1>
      <p className="text-ink-soft">{t("ranking.login.intro")}</p>
      <EnterForm next={next} />
    </main>
  );
}
