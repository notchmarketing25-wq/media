import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import type { Ad, EventItem, NewsItem } from "@/lib/content";
import { money } from "@/lib/pay";

export const bg = { pink: "bg-pink text-white", lemon: "bg-lemon text-ink", turq: "bg-turq text-ink" } as const;
export const fmt = (iso: string, l: Locale) =>
  new Intl.DateTimeFormat(l === "ar" ? "ar-EG" : "en-GB", { dateStyle: "medium", ...(iso.includes("T") ? { timeStyle: "short" } : {}) }).format(new Date(iso));

export function SectionTitle({ eyebrow, title, href, more }: { eyebrow: string; title: string; href?: string; more?: string }) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div>
        <p className="mb-2 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.25em] text-lemon"><i className="h-1 w-8 rounded-full bg-pink" />{eyebrow}</p>
        <h2 className="font-display text-3xl font-black md:text-5xl">{title}</h2>
      </div>
      {href && <Link href={href} className="shrink-0 text-sm font-bold text-turq hover:underline">{more} →</Link>}
    </div>
  );
}

export function EventCard({ e, l }: { e: EventItem; l: Locale }) {
  return (
    <Link href={`/${l}/events/${e.slug}`} className="group block overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] shadow-lg shadow-black/20 transition duration-300 hover:-translate-y-1.5 hover:border-pink/60 hover:shadow-pink/10">
      <div className={`${bg[e.color]} relative overflow-hidden p-6 text-sm font-black uppercase tracking-widest ${e.image ? "h-56" : ""}`}>
        {e.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={e.image} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />}
        {e.image && <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />}
        <span className={e.image ? "relative rounded bg-black/60 px-2 py-1 text-white" : ""}>{e.category[l]}</span>
      </div>
      <div className="space-y-2 p-6">
        <h3 className="font-display text-xl font-extrabold group-hover:text-pink">{e.title[l]}</h3>
        <p className="text-sm text-white/60">{fmt(e.date, l)}</p>
        <p className="text-sm text-white/60">{e.venue[l]}</p>
        {e.priceMin !== null && <p className="text-sm font-black text-lemon">{e.priceMin === e.priceMax ? money(e.priceMin, l) : `${money(e.priceMin, l)} – ${Number(e.priceMax).toLocaleString("en-US")}`}</p>}
      </div>
    </Link>
  );
}

export function NewsCard({ n, l }: { n: NewsItem; l: Locale }) {
  return (
    <Link href={`/${l}/news/${n.slug}`} className="group block overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] transition duration-300 hover:-translate-y-1.5 hover:border-turq/60">
      {n.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={n.image} alt="" className="h-40 w-full object-cover" loading="lazy" />}
      <div className="p-6">
      <span className={`${bg[n.color]} inline-block rounded px-2 py-1 text-xs font-black uppercase`}>{n.category[l]}</span>
      <h3 className="mt-4 font-display text-xl font-extrabold group-hover:text-pink">{n.title[l]}</h3>
      <p className="mt-2 text-sm text-white/60">{n.excerpt[l]}</p>
      <p className="mt-4 text-xs text-white/40">{fmt(n.date, l)}</p>
      </div>
    </Link>
  );
}

export function AdBanner({ a, l, tag }: { a: Ad; l: Locale; tag: string }) {
  return (
    <a href={`/go/${a.id}`} rel="sponsored" className={`${bg[a.color]} relative block overflow-hidden rounded-2xl p-8 transition hover:scale-[1.01]`}>
      {a.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={a.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />}
      <span className="absolute end-4 top-4 rounded bg-black/20 px-2 py-0.5 text-[10px] font-black uppercase">{tag}</span>
      <div className="relative">
        <h3 className="font-display text-2xl font-black">{a.title[l]}</h3>
        <p className="mt-1 font-medium opacity-80">{a.text[l]}</p>
      </div>
    </a>
  );
}
