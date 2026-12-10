import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Inter } from "next/font/google";
import { I18nProvider } from "@/lib/i18n/client";
import { getT } from "@/lib/i18n/server";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], weight: ["800"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], weight: ["400", "600", "700"] });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://trabazon.lat"),
    title: { default: `${t("common.appName")} · ${t("common.tagline")}`, template: `%s · ${t("common.appName")}` },
    description: t("common.tagline"),
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F7F1E3",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale, messages } = await getT();
  return (
    <html lang={locale} className={`${bricolage.variable} ${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-cream text-ink">
        <I18nProvider locale={locale} messages={messages}>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
