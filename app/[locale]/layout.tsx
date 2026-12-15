import type { Metadata } from "next";
import { siteOrigin } from "@/lib/origin";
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

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const base = await siteOrigin(), ar = locale === "ar";
  const desc = ar ? "نوتش ميديا — منصة إعلام وإعلانات وفعاليات: احجز تذاكرك واعرف آخر الأخبار." : "NOTCH Media — ads, events and news. Book tickets and catch the latest.";
  return {
    metadataBase: new URL(base),
    title: { default: "NOTCH Media", template: "%s | NOTCH Media" },
    description: desc,
    alternates: { languages: { ar: "/ar", en: "/en" } },
    openGraph: { type: "website", siteName: "NOTCH Media", locale: ar ? "ar_EG" : "en_US", title: "NOTCH Media", description: desc, images: [{ url: "/brand/og.png", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: "NOTCH Media", description: desc, images: ["/brand/og.png"] },
  };
}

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
