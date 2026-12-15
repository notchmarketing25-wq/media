import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, locales, t } from "@/lib/i18n";
import { events } from "@/lib/data";
import { bg, fmt } from "@/components/ui";

export const generateStaticParams = () => locales.flatMap((locale) => events.map((e) => ({ locale, slug: e.slug })));

export default async function EventPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: l, slug } = await params;
  const e = events.find((x) => x.slug === slug);
  if (!isLocale(l) || !e) notFound();
  const d = t(l);
  const wa = process.env.NEXT_PUBLIC_WHATSAPP;
  const msg = encodeURIComponent(`${e.title[l]} — ${fmt(e.date, l)}`);
  return (
    <article className="py-12">
      <Link href={`/${l}/events`} className="text-sm font-bold text-turq">← {d.detail.back}</Link>
      <div className={`${bg[e.color]} mt-6 rounded-3xl p-10 md:p-16`}>
        <p className="text-xs font-black uppercase tracking-[0.3em]">{e.category[l]}</p>
        <h1 className="mt-3 font-display text-4xl font-black md:text-6xl">{e.title[l]}</h1>
      </div>
      <dl className="mt-8 grid gap-4 md:grid-cols-3">
        {([[d.detail.when, fmt(e.date, l)], [d.detail.where, e.venue[l]], [d.detail.category, e.category[l]]] as const).map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-white/10 p-5">
            <dt className="text-xs font-bold uppercase tracking-widest text-lemon">{k}</dt>
            <dd className="mt-1 font-bold">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-8 max-w-2xl text-lg leading-relaxed text-white/80">{e.desc[l]}</p>
      {wa && <a href={`https://wa.me/${wa}?text=${msg}`} className="mt-8 inline-block rounded-full bg-pink px-6 py-3 font-black">{d.detail.book}</a>}
    </article>
  );
}
