"use client";
import { useT } from "@/lib/i18n/client";

export function LanguageToggle() {
  const { locale, setLocale, t } = useT();
  return (
    <div role="group" aria-label={t("common.language")} className="sticker inline-flex rounded-full bg-white p-0.5 text-xs font-bold">
      {(["es", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => l !== locale && setLocale(l)}
          aria-pressed={l === locale}
          className={`min-h-9 min-w-11 rounded-full px-3 uppercase tracking-wider ${l === locale ? "bg-ink text-cream" : "text-ink"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
