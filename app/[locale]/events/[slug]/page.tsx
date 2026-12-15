import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, t } from "@/lib/i18n";
import { getEvent, getSettings } from "@/lib/content";
import { getTiers, remaining } from "@/lib/tickets";
import { PAY_METHODS, payLabel } from "@/lib/pay";
import { fawaterkEnabled } from "@/lib/fawaterk";
import { bg, fmt } from "@/components/ui";
import { BookingForm, type TierView } from "@/components/BookingForm";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: l, slug } = await params;
  const e = await getEvent(slug);
  if (!e || !isLocale(l)) return {};
  return { title: e.title[l], description: e.desc[l].slice(0, 150), openGraph: { title: e.title[l], images: e.image ? [e.image] : [] } };
}

export default async function EventPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: l, slug } = await params;
  const e = await getEvent(slug);
  if (!isLocale(l) || !e) notFound();
  const d = t(l), b = d.book;
  const wa = (await getSettings()).whatsapp;
  const booking = e.bookingMode === "manual" || e.bookingMode === "online";
  const tiers = booking ? await getTiers(e.id) : [];
  const views: TierView[] = tiers.map((x) => ({ id: x.id, name: (l === "ar" && x.name_ar) || x.name_en, desc: (l === "ar" && x.desc_ar) || x.desc_en, price: x.price, left: remaining(x), max: x.max_per_order, color: x.color }));
  const methods = e.methods.filter((m) => m !== "fawaterk" || fawaterkEnabled()).map((k) => ({ key: k, label: payLabel(k, l) }));
  const photos = [...(e.image ? [e.image] : []), ...e.gallery.filter((g) => g !== e.image)];
  const msg = encodeURIComponent(`${e.title[l]} — ${fmt(e.date, l)}`);
  return (
    <article className="py-10">
      <Link href={`/${l}/events`} className="text-sm font-bold text-turq">← {d.detail.back}</Link>
      <div className={`${bg[e.color]} relative mt-6 overflow-hidden rounded-3xl p-8 md:p-14 ${e.image ? "min-h-[320px] md:min-h-[420px]" : ""} flex flex-col justify-end`}>
        {e.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={e.image} alt="" className="absolute inset-0 h-full w-full object-cover" />}
        {e.image && <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />}
        <div className={`relative ${e.image ? "text-white" : ""}`}>
          {e.category[l] && <span className="rounded bg-black/40 px-2 py-1 text-xs font-black uppercase tracking-[0.25em]">{e.category[l]}</span>}
          <h1 className="mt-3 font-display text-4xl font-black md:text-6xl">{e.title[l]}</h1>
        </div>
      </div>

      <dl className="mt-8 grid gap-4 md:grid-cols-3">
        {([[d.detail.when, fmt(e.date, l)], [d.detail.where, e.venue[l]], e.doorsAt ? [b.doors, fmt(e.doorsAt, l)] : [d.detail.category, e.category[l]]] as const).map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-white/10 p-5"><dt className="text-xs font-bold uppercase tracking-widest text-lemon">{k}</dt><dd className="mt-1 font-bold">{v || "—"}</dd></div>
        ))}
      </dl>

      {e.desc[l] && <section className="mt-10"><h2 className="mb-3 font-display text-2xl font-black">{b.about}</h2><p className="max-w-3xl whitespace-pre-line text-lg leading-relaxed text-white/80">{e.desc[l]}</p></section>}

      {photos.length > 1 && (
        <section className="mt-10"><h2 className="mb-3 font-display text-2xl font-black">{b.gallery}</h2>
          <div className="flex snap-x gap-3 overflow-x-auto pb-2">
            {photos.map((u) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={u} src={u} alt="" loading="lazy" className="h-56 w-80 shrink-0 snap-start rounded-2xl object-cover" />)}
          </div></section>
      )}

      <section id="tickets" className="mt-12">
        <h2 className="mb-4 font-display text-2xl font-black">{b.tickets}</h2>
        {e.bookingMode === "external" && e.ticketUrl && <a href={e.ticketUrl} className="inline-block rounded-full bg-lemon px-8 py-3 font-black text-ink">{b.external}</a>}
        {booking && !e.salesOpen && <p className="text-white/60">{b.notOpen}</p>}
        {booking && e.salesOpen && views.length === 0 && <p className="text-white/60">{b.comingSoon}</p>}
        {booking && e.salesOpen && views.length > 0 && methods.length > 0 && (
          <BookingForm slug={e.slug} locale={l} tiers={views} methods={methods} fee={e.fee} t={b as unknown as Record<string, string>} errors={b.errors} />
        )}
        {e.bookingMode === "none" && wa && <a href={`https://wa.me/${wa}?text=${msg}`} className="inline-block rounded-full bg-pink px-6 py-3 font-black">{d.detail.book}</a>}
      </section>

      {(e.venue[l] || e.mapUrl) && (
        <section className="mt-12 rounded-3xl border border-white/10 p-6">
          <h2 className="font-display text-2xl font-black">{b.venue}</h2>
          <p className="mt-2 text-lg font-bold">{e.venue[l]}</p>
          {e.mapUrl && <a href={e.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block font-bold text-turq underline underline-offset-4">{b.openMaps} ↗</a>}
        </section>
      )}
      <span className="hidden">{PAY_METHODS.length}</span>
    </article>
  );
}
