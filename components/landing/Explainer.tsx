import Link from "next/link";
import { Mascot } from "@/components/Mascot";
import { getT } from "@/lib/i18n/server";
import { STATUS_BG, STATUS_COLOR, STATUSES, TYPE_EMOJI, REPORT_TYPES, worstStatus, type SegmentStatus } from "@/lib/status";
import type { StripSegment } from "./SegmentStrip";

const CARD = "border-[2.5px] border-ink shadow-[0_5px_0_#1A1613]";
const WRAP = "mx-auto w-full max-w-[1160px] px-6";

/** Qué es Los Chorros + estado actual (datos de la base). */
export async function About({ segments }: { segments: StripSegment[] }) {
  const { t } = await getT();
  const worst = worstStatus(segments.map((s) => s.status));
  const active = segments.filter((s) => s.status !== "sin_datos").length;
  const counts = STATUSES.map((s) => [s, segments.filter((x) => x.status === s).length] as const).filter(([, n]) => n > 0);
  return (
    <section className="border-y-[2.5px] border-ink bg-[#FFF0C7]">
      <div className={`${WRAP} grid items-center gap-10 py-16 [grid-template-columns:repeat(auto-fit,minmax(min(360px,100%),1fr))]`}>
        <div className="flex flex-col gap-4">
          <span className="self-start rounded-full border-[2.5px] border-ink bg-white px-4 py-1.5 text-sm font-extrabold">{t("landing.about.kicker")}</span>
          <h2 className="display text-[clamp(34px,5vw,56px)]">{t("landing.about.title")}</h2>
          <p className="text-[17px] leading-relaxed">{t("landing.about.p1")}</p>
          <p className="text-[17px] leading-relaxed">{t("landing.about.p2")}</p>
        </div>
        <div className={`${CARD} flex flex-col gap-4 rounded-[28px] bg-white p-6`}>
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-ink-soft">{t("landing.about.nowTitle")}</h3>
          <div className="flex items-center gap-4">
            <Mascot status={worst} size={88} title={t(`common.status.${worst}`)} />
            <div>
              <p className="display text-[28px]">{t("landing.about.nowHeadline", { status: t(`common.status.${worst}`) })}</p>
              <p className="mt-1 text-sm text-[#3A332C]">{t(`common.statusHint.${worst}`)}</p>
            </div>
          </div>
          <p className="text-sm font-semibold">
            {active > 0 ? t("landing.about.nowCount", { n: active, total: segments.length }) : t("landing.about.nowNone")}
          </p>
          <div className="flex flex-wrap gap-2" aria-hidden>
            {counts.map(([s, n]) => (
              <span key={s} className={`flex items-center gap-1.5 rounded-full border-2 border-ink px-3 py-1 text-sm font-extrabold ${STATUS_BG[s]}`}>
                {n} · {t(`common.status.${s}`)}
              </span>
            ))}
          </div>
          <Link href="/c/los-chorros" className="press flex h-14 items-center justify-center rounded-[18px] border-[2.5px] border-ink bg-purple text-lg font-extrabold text-white shadow-[0_5px_0_#1A1613]">
            {t("landing.about.cta")}
          </Link>
        </div>
      </div>
    </section>
  );
}

function Phone({ children, tilt }: { children: React.ReactNode; tilt: string }) {
  return (
    <div className={`${tilt} w-[260px] shrink-0 rounded-[40px] border-[3px] border-ink bg-ink p-2.5 shadow-[0_8px_0_#000]`}>
      <div className="flex min-h-[470px] flex-col gap-3 overflow-hidden rounded-[30px] bg-cream p-3.5">{children}</div>
    </div>
  );
}

/** Maquetas de la app: tablero y reporte en dos toques. Mismos componentes y estados que la app real. */
export async function Previews({ segments }: { segments: StripSegment[] }) {
  const { t } = await getT();
  const worst = worstStatus(segments.map((s) => s.status));
  return (
    <section className={`${WRAP} flex flex-col gap-8 py-16`}>
      <div className="flex flex-col gap-2">
        <h2 className="display text-[clamp(34px,5vw,56px)]">{t("landing.preview.title")}</h2>
        <p className="text-[17px] text-[#3A332C]">{t("landing.preview.subtitle")}</p>
      </div>
      <div className="grid gap-12 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
        <figure className="flex flex-col items-center gap-4">
          <Phone tilt="-rotate-2">
            <div className="flex items-center justify-between">
              <span className="display text-xl">{t("landing.preview.boardTitle")}</span>
              <span className="flex items-center gap-1 text-[11px] font-extrabold"><span className="size-2 rounded-full bg-fluido" />{t("landing.hero.live")}</span>
            </div>
            <div className={`flex items-center gap-2 rounded-2xl border-[2.5px] border-ink p-2 ${STATUS_BG[worst]}`}>
              <Mascot status={worst} size={44} title="" />
              <span className="display text-lg">{t(`common.status.${worst}`)}</span>
            </div>
            {segments.slice(0, 5).map((s) => (
              <div key={s.id} className="flex items-center gap-2 rounded-xl border-2 border-ink bg-white p-1.5">
                <span className="size-3.5 shrink-0 rounded-full border-2 border-ink" style={{ background: STATUS_COLOR[s.status] }} />
                <span className="flex-1 truncate text-xs font-bold">{s.name}</span>
                <Mascot status={s.status} size={26} title="" />
              </div>
            ))}
          </Phone>
          <figcaption className="text-center">
            <p className="display text-2xl">{t("landing.preview.c1")}</p>
            <p className="mx-auto max-w-[280px] text-[15px] text-[#3A332C]">{t("landing.preview.c1b")}</p>
          </figcaption>
        </figure>
        <figure className="flex flex-col items-center gap-4">
          <Phone tilt="rotate-2">
            <span className="rounded-full bg-lime px-3 py-1 text-xs font-extrabold self-start border-2 border-ink">{t("landing.preview.reportSegment")}</span>
            <p className="display text-xl">{t("landing.preview.reportAsk")}</p>
            <div className="grid grid-cols-2 gap-2">
              {REPORT_TYPES.map((r, i) => (
                <div key={r} className={`flex min-h-[64px] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 border-ink text-xs font-extrabold ${i === 0 ? "bg-detenido shadow-[0_3px_0_#1A1613]" : "bg-white"}`}>
                  <span className="text-2xl" aria-hidden>{TYPE_EMOJI[r]}</span>
                  {t(`common.reportType.${r}`)}
                </div>
              ))}
            </div>
            <div className="mt-auto flex h-12 items-center justify-center rounded-2xl border-[2.5px] border-ink bg-purple text-base font-extrabold text-white shadow-[0_4px_0_#1A1613]">
              {t("landing.preview.reportSend")}
            </div>
          </Phone>
          <figcaption className="text-center">
            <p className="display text-2xl">{t("landing.preview.c2")}</p>
            <p className="mx-auto max-w-[280px] text-[15px] text-[#3A332C]">{t("landing.preview.c2b")}</p>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
