import { notFound } from "next/navigation";
import { isLocale, t } from "@/lib/i18n";
import { events } from "@/lib/data";
import { EventCard, SectionTitle } from "@/components/ui";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const d = t(l);
  return (
    <section className="py-12">
      <SectionTitle eyebrow="EVENTS" title={d.nav.events} />
      <div className="grid gap-5 md:grid-cols-3">{events.map((e) => <EventCard key={e.slug} e={e} l={l} />)}</div>
    </section>
  );
}
