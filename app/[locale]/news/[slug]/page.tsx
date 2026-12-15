import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, t } from "@/lib/i18n";
import { getNewsItem } from "@/lib/content";
import { bg, fmt } from "@/components/ui";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: l, slug } = await params;
  const n = await getNewsItem(slug);
  if (!n || !isLocale(l)) return {};
  const desc = (n.excerpt[l] || n.body[l]).replace(/\s+/g, " ").slice(0, 160), img = n.image ? [{ url: n.image }] : [{ url: "/brand/og.png", width: 1200, height: 630 }];
  return {
    title: n.title[l], description: desc, alternates: { canonical: `/${l}/news/${slug}`, languages: { ar: `/ar/news/${slug}`, en: `/en/news/${slug}` } },
    openGraph: { type: "article", title: n.title[l], description: desc, images: img, publishedTime: n.date },
    twitter: { card: "summary_large_image", title: n.title[l], description: desc, images: img.map((i) => i.url) },
  };
}

export default async function NewsPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: l, slug } = await params;
  const n = await getNewsItem(slug);
  if (!isLocale(l) || !n) notFound();
  const d = t(l);
  return (
    <article className="mx-auto max-w-3xl py-12">
      <Link href={`/${l}/news`} className="text-sm font-bold text-turq">← {d.detail.back}</Link>
      <span className={`${bg[n.color]} mt-6 inline-block rounded px-2 py-1 text-xs font-black uppercase`}>{n.category[l]}</span>
      <h1 className="mt-4 font-display text-4xl font-black md:text-5xl">{n.title[l]}</h1>
      <p className="mt-3 text-sm text-white/40">{fmt(n.date, l)}</p>
      {n.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={n.image} alt="" className="mt-8 w-full rounded-2xl" />}
      <p className="mt-8 whitespace-pre-line text-lg leading-relaxed text-white/80">{n.body[l]}</p>
    </article>
  );
}
