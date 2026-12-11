import type { Metadata } from "next";
import Link from "next/link";
import { Mascot } from "@/components/Mascot";
import { LanguageToggle } from "@/components/LanguageToggle";
import { getCityCorridors, type CityCorridor } from "@/components/landing/data";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t("landing.cp.title"), description: t("landing.cp.subtitle") };
}

export default async function CiudadesPage() {
  const { t } = await getT();
  const corridors = await getCityCorridors();
  const byCountry = new Map<string, Map<string, CityCorridor[]>>();
  for (const c of corridors) {
    const cities = byCountry.get(c.country) ?? new Map<string, CityCorridor[]>();
    cities.set(c.city, [...(cities.get(c.city) ?? []), c]);
    byCountry.set(c.country, cities);
  }
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6">
      <div className="flex items-center justify-between">
        <Link href="/" className="flex min-h-11 items-center text-base font-extrabold underline underline-offset-4">← {t("landing.cp.back")}</Link>
        <LanguageToggle />
      </div>
      <div>
        <h1 className="display text-5xl">{t("landing.cp.title")}</h1>
        <p className="mt-2 text-[#3A332C]">{t("landing.cp.subtitle")}</p>
      </div>
      {corridors.length === 0 && <p className="font-bold">{t("landing.cp.empty")}</p>}
      {[...byCountry].map(([country, cities]) => (
        <section key={country} className="flex flex-col gap-4">
          <h2 className="display text-2xl">{country}</h2>
          {[...cities].map(([city, list]) => (
            <div key={city} className="flex flex-col gap-2.5">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-ink-soft">{city}</h3>
              {list.map((c) => (
                <Link key={c.slug} href={`/c/${c.slug}`} className="sticker press flex min-h-[72px] items-center gap-3 rounded-3xl bg-white p-3">
                  <Mascot status={c.worst} size={56} title={t(`common.status.${c.worst}`)} />
                  <span className="flex flex-1 flex-col">
                    <span className="display text-xl">{c.name}</span>
                    <span className="text-sm font-semibold">
                      {t("landing.cp.worst")}: {t(`common.status.${c.worst}`)} · {t("landing.cp.segments", { n: c.segmentCount })}
                    </span>
                    {c.isSample && <span className="mt-1 self-start rounded-full bg-lime px-2.5 py-0.5 text-xs font-extrabold">{t("landing.cp.sample")}</span>}
                  </span>
                  <span aria-hidden className="text-2xl font-extrabold">→</span>
                </Link>
              ))}
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}
