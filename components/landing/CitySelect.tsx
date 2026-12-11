"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useT } from "@/lib/i18n/client";

export type CityOption = { label: string; slug: string | null };

/** Selector de las 14 ciudades del Builder Day: abre el corredor si está activo, si no avisa "pronto". */
export function CitySelect({ options }: { options: CityOption[] }) {
  const { t } = useT();
  const router = useRouter();
  const [soon, setSoon] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="city-select" className="text-sm font-extrabold uppercase tracking-wider text-ink-soft">
        {t("landing.cities.selectLabel")}
      </label>
      <div className="relative">
        <select
          id="city-select"
          defaultValue=""
          onChange={(e) => {
            const o = options[Number(e.target.value)];
            if (!o) return;
            if (o.slug) router.push(`/c/${o.slug}`);
            else setSoon(o.label);
          }}
          className="sticker h-14 w-full appearance-none rounded-[18px] bg-white px-4 pr-12 text-lg font-extrabold"
        >
          <option value="" disabled>{t("landing.cities.selectPlaceholder")}</option>
          {options.map((o, i) => (
            <option key={o.label} value={i}>
              {o.label}{o.slug ? "" : ` · ${t("landing.cities.soonShort")}`}
            </option>
          ))}
        </select>
        <span aria-hidden className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xl font-extrabold">▾</span>
      </div>
      {soon && <p role="status" className="rounded-2xl border-2 border-dashed border-ink bg-white px-4 py-2.5 font-bold">{t("landing.cities.soon", { city: soon })}</p>}
    </div>
  );
}
