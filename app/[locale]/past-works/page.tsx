import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { str } from "@/lib/strings";
import { getPastEvents } from "@/lib/content";
import { fmt, SectionTitle } from "@/components/ui";

export default async function PastWorks({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const x = str(l).ev;
  const events = await getPastEvents();
  return (
    <section className="py-12">
      <SectionTitle eyebrow="PORTFOLIO" title={x.pastTitle} />
      <p className="-mt-4 mb-8 text-white/60">{x.pastSub}</p>
      {events.length === 0 && <p className="text-white/50">{x.pastEmpty}</p>}
      <div className="space-y-12">
        {events.map((e) => {
          const photos = [...(e.image ? [e.image] : []), ...e.gallery.filter((g) => g !== e.image)];
          return (
            <div key={e.slug}>
              <Link href={`/${l}/events/${e.slug}`} className="font-display text-2xl font-black hover:text-pink">{e.title[l]}</Link>
              <p className="mb-3 text-sm text-white/50">{fmt(e.date, l)} · {e.venue[l]}</p>
              <div className="flex snap-x gap-3 overflow-x-auto pb-2">
                {photos.map((u) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={u} src={u} alt="" loading="lazy" className="h-60 w-80 shrink-0 snap-start rounded-2xl object-cover" />)}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
