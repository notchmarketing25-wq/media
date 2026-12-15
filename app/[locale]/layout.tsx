import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Montserrat, Cairo } from "next/font/google";
import "../globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { isLocale } from "@/lib/i18n";
import { getSettings } from "@/lib/content";
import { WideBanner } from "@/components/WideBanner";

const latin = Montserrat({ subsets: ["latin"], weight: ["400", "500", "700", "800", "900"], variable: "--font-display" });
const arabic = Cairo({ subsets: ["arabic", "latin"], weight: ["400", "600", "700", "900"], variable: "--font-ar" });

export const metadata: Metadata = {
  title: { default: "NOTCH Media", template: "%s | NOTCH Media" },
  description: "NOTCH Media — Ads · Events · News",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
};

export const dynamic = "force-dynamic";

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={`${latin.variable} ${arabic.variable}`}>
      <body className="font-display antialiased">
        <noscript><style>{".rv{opacity:1;transform:none}"}</style></noscript>
        <Header l={locale} />
        <main className="mx-auto max-w-6xl px-5"><WideBanner slot="top" l={locale} />{children}<WideBanner slot="bottom" l={locale} /></main>
        <Footer l={locale} s={await getSettings()} />
      </body>
    </html>
  );
}
