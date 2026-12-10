// Un archivo JSON por módulo y por idioma. Cada sesión edita SOLO el archivo de su módulo.
import esCommon from "@/messages/es/common.json";
import esDashboard from "@/messages/es/dashboard.json";
import esMap from "@/messages/es/map.json";
import esRanking from "@/messages/es/ranking.json";
import esAlerts from "@/messages/es/alerts.json";
import esLanding from "@/messages/es/landing.json";
import enCommon from "@/messages/en/common.json";
import enDashboard from "@/messages/en/dashboard.json";
import enMap from "@/messages/en/map.json";
import enRanking from "@/messages/en/ranking.json";
import enAlerts from "@/messages/en/alerts.json";
import enLanding from "@/messages/en/landing.json";

export const LOCALES = ["es", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "es";
export const LOCALE_COOKIE = "lang";

export type Messages = Record<string, unknown>;

const dictionaries: Record<Locale, Messages> = {
  es: { common: esCommon, dashboard: esDashboard, map: esMap, ranking: esRanking, alerts: esAlerts, landing: esLanding },
  en: { common: enCommon, dashboard: enDashboard, map: enMap, ranking: enRanking, alerts: enAlerts, landing: enLanding },
};

export function getMessages(locale: Locale): Messages {
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
}

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

/** t("common.status.fluido") · t("common.minutesAgo", { n: 4 }) */
export function translate(messages: Messages, key: string, vars?: Record<string, string | number>): string {
  const value = key.split(".").reduce<unknown>((acc, part) => (acc && typeof acc === "object" ? (acc as Record<string, unknown>)[part] : undefined), messages);
  if (typeof value !== "string") return key;
  return vars ? value.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : value;
}
