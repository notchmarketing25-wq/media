import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, locales, t } from "@/lib/i18n";
import { news } from "@/lib/data";
import { bg, fmt } from "@/components/ui";

export const generateStaticParams = () => locales.flatMap((locale) => news.map((n) => ({ locale, slug: n.slug })));

export default async function NewsPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: l, slug } = await params;
  const n = news.find((x) => x.slug === slug);
  if (!isLocale(l) || !n) notFound();
  const d = t(l);
  return (
    <article className="mx-auto max-w-3xl py-12">
      <Link href={`/${l}/news`} className="text-sm font-bold text-turq">← {d.detail.back}</Link>
      <span className={`${bg[n.color]} mt-6 inline-block rounded px-2 py-1 text-xs font-black uppercase`}>{n.category[l]}</span>
      <h1 className="mt-4 font-display text-4xl font-black md:text-5xl">{n.title[l]}</h1>
      <p className="mt-3 text-sm text-white/40">{fmt(n.date, l)}</p>
      <p className="mt-8 text-lg leading-relaxed text-white/80">{n.body[l]}</p>
    </article>
  );
}
