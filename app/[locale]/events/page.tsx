import { Reveal } from "@/components/Reveal";
import { notFound } from "next/navigation";
import { isLocale, t } from "@/lib/i18n";
import { getEvents, getAds } from "@/lib/content";
import { AdBanner, EventCard, SectionTitle } from "@/components/ui";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const d = t(l);
  const [items, ads] = await Promise.all([getEvents(100, true), getAds("events")]);
  return (
    <section className="py-12">
      <SectionTitle eyebrow="EVENTS" title={d.nav.events} />
      {ads.length > 0 && <div className="mb-8 grid gap-4 md:grid-cols-2">{ads.map((a) => <AdBanner key={a.id} a={a} l={l} tag={d.sections.sponsored} />)}</div>}
      {items.length === 0 && <p className="text-white/50">{d.empty.events}</p>}
      <div className="grid gap-5 md:grid-cols-3">{items.map((e, i) => <Reveal key={e.slug} delay={(i % 3) * 90}><EventCard e={e} l={l} /></Reveal>)}</div>
    </section>
  );
}
