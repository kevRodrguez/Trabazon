import { cookies, headers } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, getMessages, isLocale, translate, type Locale } from "./dictionaries";

export async function getLocale(): Promise<Locale> {
  const c = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(c)) return c;
  const accept = (await headers()).get("accept-language") ?? "";
  return accept.toLowerCase().startsWith("en") ? "en" : DEFAULT_LOCALE;
}

/** En Server Components: const { t, locale } = await getT(); */
export async function getT() {
  const locale = await getLocale();
  const messages = getMessages(locale);
  return { locale, messages, t: (key: string, vars?: Record<string, string | number>) => translate(messages, key, vars) };
}
