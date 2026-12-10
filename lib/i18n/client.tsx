"use client";
import { createContext, useCallback, useContext, type ReactNode } from "react";
import { LOCALE_COOKIE, translate, type Locale, type Messages } from "./dictionaries";

const I18nContext = createContext<{ locale: Locale; messages: Messages } | null>(null);

export function I18nProvider({ locale, messages, children }: { locale: Locale; messages: Messages; children: ReactNode }) {
  return <I18nContext.Provider value={{ locale, messages }}>{children}</I18nContext.Provider>;
}

/** En Client Components: const { t, locale, setLocale } = useT(); */
export function useT() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useT debe usarse dentro de <I18nProvider>");
  const t = useCallback((key: string, vars?: Record<string, string | number>) => translate(ctx.messages, key, vars), [ctx.messages]);
  const setLocale = useCallback((l: Locale) => {
    document.cookie = `${LOCALE_COOKIE}=${l}; path=/; max-age=31536000; samesite=lax`;
    window.location.reload();
  }, []);
  return { t, locale: ctx.locale, setLocale };
}
