import Link from "next/link";
import { Mascot } from "@/components/Mascot";
import { Avatar } from "@/components/Avatar";
import { LanguageToggle } from "@/components/LanguageToggle";
import { getT } from "@/lib/i18n/server";
import { STATUSES, type SegmentStatus } from "@/lib/status";
import type { CityCorridor } from "./data";
import { CitySelect } from "./CitySelect";
import { SupabaseLogo } from "./SupabaseLogo";
import { SegmentStrip, type StripSegment } from "./SegmentStrip";

const H2 = "display text-[clamp(34px,5vw,56px)]";
const CARD = "border-[2.5px] border-ink shadow-[0_5px_0_#1A1613]";
const SOFT: Record<SegmentStatus, string> = { fluido: "#D6F5E1", lento: "#FFF0C7", detenido: "#FFE0D1", cerrado: "#FFD7DB", sin_datos: "#EDE7DA" };
const WRAP = "mx-auto w-full max-w-[1160px] px-6";

export async function Header() {
  const { t } = await getT();
  return (
    <header className={`${WRAP} flex flex-wrap items-center justify-between gap-4 py-5`}>
      <Link href="/" className="flex items-center gap-2.5 no-underline">
        <Mascot status="detenido" size={44} title="" />
        <span className="display text-[28px]">{t("common.appName")}</span>
      </Link>
      <div className="flex items-center gap-2.5">
        <LanguageToggle />
        <Link href="/c/los-chorros" className="flex h-12 items-center rounded-2xl bg-ink px-5 text-[15px] font-extrabold text-cream shadow-[0_4px_0_#FF6B2C]">
          {t("landing.nav.openApp")}
        </Link>
      </div>
    </header>
  );
}

export async function Hero({ segments, hasChorros }: { segments: StripSegment[]; hasChorros: boolean }) {
  const { t } = await getT();
  return (
    <section id="inicio" className={`${WRAP} grid items-center gap-12 pb-16 pt-8 [grid-template-columns:repeat(auto-fit,minmax(min(420px,100%),1fr))]`}>
      <div className="flex flex-col gap-5">
        <div className="self-start rounded-full border-[2.5px] border-ink bg-lime px-4 py-2 text-sm font-extrabold">{t("landing.hero.badge")}</div>
        <h1 className="display text-[clamp(44px,7vw,84px)] leading-[0.95] [text-wrap:balance]">{t("landing.hero.title")}</h1>
        <p className="max-w-[520px] text-[19px] leading-normal text-[#3A332C]">{t("landing.hero.subtitle")}</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/c/los-chorros" className={`${CARD} press flex h-[60px] items-center rounded-[20px] bg-purple px-6 text-[19px] font-extrabold text-white`}>
            {t("landing.hero.ctaLive")}
          </Link>
          <Link href="/ciudades" className={`${CARD} press flex h-[60px] items-center rounded-[20px] bg-white px-6 text-[17px] font-extrabold`}>
            {t("landing.hero.ctaCities")}
          </Link>
        </div>
      </div>
      {hasChorros && (
        <div className="relative flex flex-col gap-2.5 rounded-[36px] bg-ink p-6 shadow-[0_8px_0_#000]">
          <div className="flex items-center justify-between px-1 pb-1.5 text-cream">
            <span className="display text-[22px]">{t("landing.hero.cardTitle")}</span>
            <span className="flex items-center gap-1.5 text-[13px] font-bold text-lime">
              <span className="size-[9px] rounded-full bg-fluido" />
              {t("landing.hero.live")}
            </span>
          </div>
          <SegmentStrip initial={segments} />
          <div className="animate-bob absolute -right-4 -top-9">
            <Avatar id={3} size={76} />
          </div>
        </div>
      )}
    </section>
  );
}

export async function How() {
  const { t } = await getT();
  const steps = [
    { n: 1, k: "s1", bg: "#D6F5E1", art: <Mascot status="fluido" size={72} title="" /> },
    { n: 2, k: "s2", bg: "#FFE0D1", art: <Mascot status="detenido" size={72} title="" /> },
    { n: 3, k: "s3", bg: "#E6DEFF", art: <Avatar id={0} size={72} /> },
  ];
  return (
    <section className="border-y-[2.5px] border-ink bg-white">
      <div className={`${WRAP} flex flex-col gap-8 py-16`}>
        <h2 className={H2}>{t("landing.how.title")}</h2>
        <div className="grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr))]">
          {steps.map((s) => (
            <div key={s.n} className={`${CARD} flex flex-col gap-3 rounded-[28px] p-6`} style={{ background: s.bg }}>
              <div className="flex items-start justify-between">
                <span className="display text-[56px]">{s.n}</span>
                {s.art}
              </div>
              <h3 className="display text-[28px]">{t(`landing.how.${s.k}.title`)}</h3>
              <p className="text-base leading-normal">{t(`landing.how.${s.k}.body`)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export async function Faces() {
  const { t } = await getT();
  return (
    <section className={`${WRAP} flex flex-col gap-7 py-16`}>
      <h2 className={H2}>{t("landing.faces.title")}</h2>
      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr))]">
        {STATUSES.map((s) => (
          <div key={s} className="flex flex-col items-center gap-2 rounded-[26px] border-[2.5px] border-ink p-[18px] text-center" style={{ background: SOFT[s] }}>
            <Mascot status={s} size={88} title={t(`common.status.${s}`)} />
            <div className="display text-[22px]">{t(`common.status.${s}`)}</div>
            <div className="text-sm text-[#3A332C]">{t(`common.statusHint.${s}`)}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

export async function RankStories() {
  const { t } = await getT();
  const podium = [
    { h: "@volcan_zen", a: 5, n: 2, size: 72, box: "bg-cream w-[150px] p-4", num: "text-[34px]" },
    { h: "@torogoz_atento", a: 0, n: 1, size: 88, box: "bg-lime w-[170px] p-[18px] mb-7", num: "text-[44px]" },
    { h: "@tacuacin_9", a: 13, n: 3, size: 72, box: "bg-cream w-[150px] p-4", num: "text-[34px]" },
  ];
  return (
    <section className="border-y-[2.5px] border-ink bg-purple text-white">
      <div className={`${WRAP} grid items-center gap-10 py-16 [grid-template-columns:repeat(auto-fit,minmax(min(360px,100%),1fr))]`}>
        <div className="flex flex-col gap-[18px]">
          <h2 className={H2}>{t("landing.rank.title")}</h2>
          <p className="text-lg leading-normal">{t("landing.rank.body")}</p>
          <div className="flex flex-col gap-2 text-[17px] font-semibold">
            {[["+10", "p1"], ["+5", "p2"], ["+2", "p3"]].map(([n, k]) => (
              <div key={k} className="flex gap-3">
                <span className="min-w-11 font-extrabold text-lime">{n}</span>
                {t(`landing.rank.${k}`)}
              </div>
            ))}
          </div>
          <Link href="/entrar" className={`${CARD} press flex h-14 items-center self-start rounded-[18px] bg-lime px-6 text-lg font-extrabold text-ink`}>
            {t("landing.rank.cta")}
          </Link>
        </div>
        <div className="flex items-end justify-center gap-3 text-ink">
          {podium.map((p) => (
            <div key={p.n} className={`${CARD} flex flex-col items-center gap-1.5 rounded-3xl ${p.box}`}>
              <Avatar id={p.a} size={p.size} />
              <span className="text-sm font-extrabold">{p.h}</span>
              <span className={`display ${p.num}`}>{p.n}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export async function Cities({ cities }: { cities: CityCorridor[] }) {
  const { t } = await getT();
  const active = new Set(cities.map((c) => c.city));
  const soon = t("landing.cities.soonList").split("|").filter((c) => !active.has(c));
  const keys = t("landing.cities.allCities").split("|");
  const labels = t("landing.cities.allLabels").split("|");
  const options = keys.map((k, i) => ({ label: labels[i] ?? k, slug: cities.find((c) => c.city === k)?.slug ?? null }));
  return (
    <section id="ciudades" className={`${WRAP} flex flex-col gap-7 py-16`}>
      <div className="flex flex-col gap-2.5">
        <h2 className={H2}>{t("landing.cities.title")}</h2>
        <p className="flex items-center gap-2 text-[17px] text-[#3A332C]"><SupabaseLogo size={22} className="shrink-0" />{t("landing.cities.subtitle")}</p>
      </div>
      <CitySelect options={options} />
      <div className="flex flex-col gap-3">
        {cities.map((c) => (
          <Link key={c.slug} href={`/c/${c.slug}`} className={`${CARD} press flex flex-wrap items-center gap-4 rounded-[28px] px-[22px] py-[18px] ${c.isSample ? "bg-white" : "bg-lime"}`}>
            <Mascot status={c.worst} size={64} title={t(`common.status.${c.worst}`)} />
            <span className="flex min-w-[200px] flex-1 flex-col">
              <span className="display text-[28px]">{c.name}</span>
              <span className="font-semibold">
                {c.city}, {c.country} · {c.isSample ? t("landing.cities.sample") : t("landing.cities.active")} · {t(`common.status.${c.worst}`)}
              </span>
            </span>
            <span className="rounded-full bg-ink px-[18px] py-2.5 text-base font-extrabold text-cream">{t("landing.cities.view")}</span>
          </Link>
        ))}
      </div>
      <div className="flex flex-wrap gap-2.5">
        {soon.map((c) => (
          <span key={c} className="rounded-full border-2 border-dashed border-ink bg-white px-4 py-2.5 text-[15px] font-bold">
            {t("landing.cities.soon", { city: c })}
          </span>
        ))}
      </div>
      <Link href="/ciudades" className="self-start text-base font-extrabold underline underline-offset-4">
        {t("landing.cities.seeAll")} →
      </Link>
    </section>
  );
}

const LINKS = [
  ["LinkedIn", "https://www.linkedin.com/in/kevrodrguez/"],
  ["Instagram", "https://www.instagram.com/kev_rodrguez/"],
  ["GitHub", "https://github.com/kevRodrguez"],
  ["itskev.app", "https://itskev.app/"],
];

export async function Footer() {
  const { t } = await getT();
  return (
    <footer className="bg-ink text-cream">
      <div className={`${WRAP} flex flex-wrap items-center justify-between gap-5 py-10`}>
        <div className="flex flex-col gap-1.5">
          <span className="display text-[26px]">{t("common.appName")}</span>
          <span className="flex items-center gap-2 text-sm text-sin-datos"><SupabaseLogo size={18} className="shrink-0" />{t("landing.footer.madeIn")}</span>
        </div>
        <div className="rounded-[18px] border-[2.5px] border-cream bg-lento px-[18px] py-3 text-[15px] font-extrabold text-ink">{t("common.neverWhileDriving")}</div>
      </div>
      <div className={`${WRAP} flex flex-wrap items-center gap-2.5 pb-9`}>
        <span className="mr-1.5 text-sm text-sin-datos">{t("landing.footer.createdBy")}</span>
        {LINKS.map(([label, href]) => (
          <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="flex h-11 items-center rounded-full border-2 border-cream px-4 text-sm font-bold">
            {label} ↗
          </a>
        ))}
        <LanguageToggle />
      </div>
    </footer>
  );
}
