import Link from "next/link";
import { notFound } from "next/navigation";
import { getCorridor } from "@/lib/corridor-data";
import { createClient } from "@/lib/supabase/server";
import { getT } from "@/lib/i18n/server";
import { Avatar } from "@/components/Avatar";
import { ChorritosButton } from "@/components/ranking/ChorritosButton";

export default async function RankingPage({ params, searchParams }: PageProps<"/c/[slug]/ranking">) {
  const { slug } = await params;
  const sp = await searchParams;
  const data = await getCorridor(slug);
  if (!data) notFound();
  const { t } = await getT();
  const { corridor, segments } = data;
  const tramo = typeof sp.tramo === "string" ? sp.tramo : undefined;
  const seg = segments.find((s) => s.id === tramo) ?? segments[0];

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  const registered = !!user && !user.is_anonymous;

  const [{ data: board }, profileRes, balanceRes, rankRes] = await Promise.all([
    seg
      ? supabase.from("segment_leaderboard_weekly").select("username, avatar_id, points, rank").eq("segment_id", seg.id).order("rank").limit(10)
      : Promise.resolve({ data: [] as { username: string; avatar_id: number; points: number; rank: number }[] }),
    registered ? supabase.from("profiles").select("username, avatar_id").maybeSingle() : Promise.resolve({ data: null }),
    registered ? supabase.rpc("my_balance") : Promise.resolve({ data: 0 }),
    registered && seg ? supabase.rpc("my_rank", { p_segment_id: seg.id }) : Promise.resolve({ data: null }),
  ]);
  const rows = board ?? [];
  const me = profileRes.data;
  const balance = (balanceRes.data as number | null) ?? 0;
  const myRank = Array.isArray(rankRes.data) ? rankRes.data[0] : null;
  const podium = [rows[1], rows[0], rows[2]];
  const podiumH = ["h-20", "h-28", "h-16"];
  const podiumBg = ["bg-blue", "bg-lime", "bg-lento"];

  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col gap-4 px-4 pb-10 pt-4">
      <header className="flex items-center justify-between">
        <Link href={`/c/${slug}`} className="sticker-sm press inline-flex min-h-11 items-center rounded-full bg-white px-4" aria-label={t("ranking.back")}>
          ←
        </Link>
        <div className="text-center">
          <p className="label text-ink-soft">{corridor.name}</p>
          <h1 className="display text-2xl">{t("ranking.title")}</h1>
        </div>
        <ChorritosButton slug={slug} />
      </header>

      <section className="sticker rounded-3xl bg-purple p-4 text-white">
        <p className="label opacity-80">{t("ranking.yourBalance")}</p>
        <p className="display text-5xl">{balance} <span className="text-2xl">Ch</span></p>
        {seg && registered && (
          <p className="mt-1">
            {myRank?.rank
              ? t("ranking.yourRank", { rank: myRank.rank, segment: seg.name })
              : t("ranking.noRankYet", { segment: seg.name })}
          </p>
        )}
        {registered && me && seg ? (
          <a
            href={`/api/story?slug=${slug}&tramo=${seg.id}`}
            target="_blank"
            rel="noreferrer"
            className="sticker-sm press mt-3 inline-flex min-h-11 items-center rounded-full bg-lime px-4 font-bold text-ink"
          >
            📸 {t("ranking.share")}
          </a>
        ) : registered && !me ? (
          <Link href={`/registro?next=/c/${slug}/ranking`} className="sticker-sm press mt-3 inline-flex min-h-11 items-center rounded-full bg-lime px-4 font-bold text-ink">
            {t("ranking.createProfile")}
          </Link>
        ) : (
          <Link href={`/entrar?next=/c/${slug}/ranking`} className="sticker-sm press mt-3 inline-flex min-h-11 items-center rounded-full bg-lime px-4 font-bold text-ink">
            {t("ranking.noAccount")}
          </Link>
        )}
      </section>

      <nav aria-label={t("ranking.segmentChips")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {segments.map((s) => (
          <Link
            key={s.id}
            href={`/c/${slug}/ranking?tramo=${s.id}`}
            scroll={false}
            className={`sticker-sm inline-flex min-h-11 shrink-0 items-center rounded-full px-4 ${s.id === seg?.id ? "bg-ink text-white" : "bg-white"}`}
            aria-current={s.id === seg?.id ? "page" : undefined}
          >
            {s.name}
          </Link>
        ))}
      </nav>

      {rows.length === 0 ? (
        <p className="sticker rounded-3xl bg-white p-5 text-center">{t("ranking.empty")}</p>
      ) : (
        <>
          <section className="flex items-end justify-center gap-3 pt-2">
            {podium.map((r, i) =>
              r ? (
                <div key={r.username} className="flex w-24 flex-col items-center gap-1">
                  <Avatar id={r.avatar_id} size={i === 1 ? 64 : 52} />
                  <p className="max-w-full truncate text-sm">@{r.username}</p>
                  <div className={`sticker flex w-full flex-col items-center justify-start rounded-t-2xl ${podiumH[i]} ${podiumBg[i]}`}>
                    <span className="display text-3xl">{r.rank}</span>
                    <span className="text-xs">{t("ranking.pointsShort", { n: r.points })}</span>
                  </div>
                </div>
              ) : (
                <div key={i} className="w-24" />
              ),
            )}
          </section>
          <ol className="flex flex-col gap-2">
            {rows.map((r) => {
              const mine = me && r.username.toLowerCase() === me.username.toLowerCase();
              return (
                <li key={r.username} className={`sticker-sm flex min-h-14 items-center gap-3 rounded-2xl px-3 ${mine ? "bg-lime" : "bg-white"}`}>
                  <span className="display w-6 text-center text-lg">{r.rank}</span>
                  <Avatar id={r.avatar_id} size={36} />
                  <span className="flex-1 truncate">
                    @{r.username} {mine && <span className="text-ink-soft">({t("ranking.you")})</span>}
                  </span>
                  <span className="font-bold">{t("ranking.pointsShort", { n: r.points })}</span>
                </li>
              );
            })}
          </ol>
        </>
      )}

      <section className="sticker rounded-3xl bg-white p-4">
        <h2 className="display mb-2 text-xl">{t("ranking.howTitle")}</h2>
        <ul className="flex flex-col gap-2">
          {[
            ["howConfirmed", "+10"],
            ["howClear", "+5"],
            ["howVote", "+2"],
            ["howNone", "0"],
          ].map(([k, v]) => (
            <li key={k} className="flex items-center justify-between gap-2">
              <span>{t(`ranking.${k}`)}</span>
              <span className="sticker-sm rounded-full bg-lime px-2 font-bold">{v}</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-center text-sm text-ink-soft">
        {t("ranking.footer")} <strong className="text-ink">⚠️ {t("ranking.neverWhileDriving")}</strong>
      </p>
    </main>
  );
}
