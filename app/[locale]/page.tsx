import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, t } from "@/lib/i18n";
import { getActiveSponsors, getAds, getEvents, getNews } from "@/lib/content";
import { str } from "@/lib/strings";
import { AdBanner, EventCard, NewsCard, SectionTitle } from "@/components/ui";
import { Logo } from "@/components/Logo";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const d = t(l);
  const [ads, events, news, sponsors] = await Promise.all([getAds("home"), getEvents(3, true), getNews(3), getActiveSponsors()]);
  return (
    <>
      <section className="flex flex-col items-center gap-10 py-16 md:flex-row md:py-24">
        <div className="flex-1">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.3em] text-lemon">{d.hero.eyebrow}</p>
          <h1 className="font-display text-4xl font-black leading-tight md:text-6xl">{d.hero.title}</h1>
          <p className="mt-5 max-w-xl text-lg text-white/70">{d.hero.sub}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${l}/events`} className="rounded-full bg-pink px-6 py-3 font-black">{d.hero.cta1}</Link>
            <Link href={`/${l}/advertise`} className="rounded-full border border-white/30 px-6 py-3 font-black hover:border-lemon hover:text-lemon">{d.hero.cta2}</Link>
          </div>
        </div>
        <Logo className="h-48 md:h-72" label="#EE1F6F" />
      </section>

      {ads.length > 0 && (
        <section className="py-10">
          <div className="grid gap-4 md:grid-cols-2">{ads.map((a) => <AdBanner key={a.id} a={a} l={l} tag={d.sections.sponsored} />)}</div>
        </section>
      )}

      <section className="py-12">
        <SectionTitle eyebrow="EVENTS" title={d.sections.events} href={`/${l}/events`} more={d.sections.all} />
        <div className="grid gap-5 md:grid-cols-3">{events.map((e) => <EventCard key={e.slug} e={e} l={l} />)}</div>
      </section>

      <section className="py-12">
        <SectionTitle eyebrow="NEWS" title={d.sections.news} href={`/${l}/news`} more={d.sections.all} />
        <div className="grid gap-5 md:grid-cols-3">{news.map((n) => <NewsCard key={n.slug} n={n} l={l} />)}</div>
      </section>
      {sponsors.length > 0 && (
        <section className="py-12">
          <p className="mb-6 text-center text-xs font-bold uppercase tracking-[0.3em] text-white/40">{str(l).sp.our}</p>
          <div className="flex flex-wrap items-center justify-center gap-8">
            {sponsors.map((sp) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={sp.logo} src={sp.logo} alt={sp.company} className="h-12 max-w-[9rem] object-contain opacity-80" loading="lazy" />)}
          </div>
        </section>
      )}
    </>
  );
}
