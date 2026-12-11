import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";
import { ProfileForm } from "@/components/ranking/ProfileForm";

export default async function RegistroPage({ searchParams }: PageProps<"/registro">) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const { data: corridors } = await supabase.from("corridors").select("id, slug, name").eq("is_active", true).order("name");
  const fallback = corridors?.[0] ? `/c/${corridors[0].slug}/ranking` : "/";
  const next = typeof sp.next === "string" && sp.next.startsWith("/") ? sp.next : fallback;
  if (!auth.user || auth.user.is_anonymous) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  const { data: existing } = await supabase.from("profiles").select("user_id").maybeSingle();
  if (existing) redirect(next);
  const { t } = await getT();
  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col gap-4 px-4 py-6">
      <h1 className="display text-4xl">{t("ranking.profile.title")}</h1>
      <ProfileForm email={auth.user.email ?? ""} corridors={corridors ?? []} next={next} />
    </main>
  );
}
