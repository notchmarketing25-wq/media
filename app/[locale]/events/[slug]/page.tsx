import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale, t } from "@/lib/i18n";
import { getActiveSponsors, getEvent, getSettings } from "@/lib/content";
import { getTiers, remaining } from "@/lib/tickets";
import { getSeats } from "@/lib/seats";
import { PAY_METHODS, payLabel } from "@/lib/pay";
import { fawaterkEnabled } from "@/lib/fawaterk";
import { bg, fmt } from "@/components/ui";
import { BookingForm, type TierView } from "@/components/BookingForm";
import { ShareButton } from "@/components/ShareButton";
import { FACILITIES } from "@/lib/facilities";
import { str } from "@/lib/strings";
import { WideBanner } from "@/components/WideBanner";
import { Reveal } from "@/components/Reveal";
import { Icon } from "@/components/Icon";
import { BrandWall } from "@/components/BrandWall";
import { cfg, captchaKey, googleOn, mailOn } from "@/lib/cfg";
import { getCustomer } from "@/lib/customer";
import { siteOrigin } from "@/lib/origin";

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: l, slug } = await params;
  const e = await getEvent(slug);
  if (!e || !isLocale(l)) return {};
  const desc = e.desc[l].replace(/\s+/g, " ").slice(0, 160), img = e.image ? [{ url: e.image }] : [{ url: "/brand/og.png", width: 1200, height: 630 }];
  return {
    title: e.title[l], description: desc,
    alternates: { canonical: `/${l}/events/${slug}`, languages: { ar: `/ar/events/${slug}`, en: `/en/events/${slug}` } },
    openGraph: { type: "website", title: e.title[l], description: desc, images: img, locale: l === "ar" ? "ar_EG" : "en_US" },
    twitter: { card: "summary_large_image", title: e.title[l], description: desc, images: img.map((i) => i.url) },
  };
}

export default async function EventPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: l, slug } = await params;
  const e = await getEvent(slug);
  if (!isLocale(l) || !e) notFound();
  const d = t(l), b = d.book;
  const wa = (await getSettings()).whatsapp;
  const booking = e.bookingMode === "manual" || e.bookingMode === "online";
  const tiers = booking ? await getTiers(e.id) : [];
  const seatMaps = new Map(await Promise.all(tiers.filter((x) => x.seated).map(async (x) => [x.id, await getSeats(x.id)] as const)));
  const views: TierView[] = tiers.map((x) => ({ seats: seatMaps.get(x.id), id: x.id, name: (l === "ar" && x.name_ar) || x.name_en, desc: (l === "ar" && x.desc_ar) || x.desc_en, price: x.price, left: x.seated ? (seatMaps.get(x.id) ?? []).filter((z) => !z.taken && !z.blocked).length : remaining(x), max: x.max_per_order, color: x.color, stageKind: x.stage_kind, seatMode: x.seat_mode, pricing: x.table_pricing, minGuests: Number(x.min_guests) || 0, perRow: Number(x.plan_cols) || 0, weight: Number(x.plan_weight) || 1, area: x.plan_area || "full", sections: (() => { try { const a = JSON.parse(x.plan_sections || "[]"); return Array.isArray(a) ? a : []; } catch { return []; } })(), stageLabel: x.stage_kind === "custom" ? x.stage_label : null }));
  const methods = e.methods.filter((m) => m !== "fawaterk" || fawaterkEnabled()).map((k) => ({ key: k, label: payLabel(k, l) }));
  const photos = [...(e.image ? [e.image] : []), ...e.gallery.filter((g) => g !== e.image)];
  const x = str(l).ev;
  const me = await getCustomer();
  const c = await cfg();
  const auth = { t: str(l).acc as unknown as Record<string, string>, errors: str(l).acc.errors as Record<string, string>, captcha: captchaKey(c), google: googleOn(c), canReset: mailOn(c) };
  const pad = (n: number) => String(n).padStart(2, "0");
  const toG = (iso: string, plusH = 0) => { const dt = new Date(iso + "Z"); dt.setUTCHours(dt.getUTCHours() + plusH); return `${dt.getUTCFullYear()}${pad(dt.getUTCMonth() + 1)}${pad(dt.getUTCDate())}T${pad(dt.getUTCHours())}${pad(dt.getUTCMinutes())}00`; };
  const gcal = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(e.title.en)}&dates=${toG(e.date)}/${toG(e.date, 3)}&location=${encodeURIComponent(e.venue.en)}`;
  const rules = e.entryRules[l].split("\n").map((r) => r.trim()).filter(Boolean);
  const msg = encodeURIComponent(`${e.title[l]} — ${fmt(e.date, l)}`);
  const origin = await siteOrigin();
  const prices = views.map((v) => v.price);
  const absImg = (u: string) => (u.startsWith("http") ? u : `${origin}${u}`);
  const ld = {
    "@context": "https://schema.org", "@type": "Event", name: e.title[l], description: e.desc[l].slice(0, 300), startDate: e.date, inLanguage: l,
    eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: e.venue[l] || e.venue.en, address: e.venue[l] || e.venue.en },
    ...(e.image ? { image: [absImg(e.image)] } : {}),
    organizer: { "@type": "Organization", name: "Ceen", url: origin },
    ...(prices.length ? { offers: { "@type": "AggregateOffer", priceCurrency: "EGP", lowPrice: Math.min(...prices), highPrice: Math.max(...prices), availability: views.every((v) => v.left === 0) ? "https://schema.org/SoldOut" : "https://schema.org/InStock", url: `${origin}/${l}/events/${slug}` } } : {}),
  };
  return (
    <article className="event-hero-page pb-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />

      {/* هيرو الفعالية */}
      <header className={`${e.image ? "" : bg[e.color]} event-hero relative isolate mx-[calc(50%-50vw)] overflow-hidden`}>
        {e.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={e.image} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_25%]" />}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgba(13,15,14,.95),rgba(13,15,14,.45)_55%,rgba(13,15,14,.2))]" />
        <div className="absolute -end-24 -top-24 -z-10 h-72 w-72 rounded-full bg-turq/30 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-5">
        <Link href={`/${l}/events`} className="absolute right-5 top-5 z-10 inline-flex items-center gap-1 rounded-full bg-black/45 px-3 py-1.5 text-xs font-bold text-white backdrop-blur md:top-8 md:text-sm"><Icon n={l === "ar" ? "arrow" : "chevronL"} className="h-4 w-4" />{d.detail.back}</Link>
        {(e.organizerLogo || e.partnerLogos.length > 0) && (
          <div dir="ltr" className="absolute left-5 top-5 z-10 flex max-w-[70%] flex-wrap items-center gap-2 md:top-8">
            {[...(e.organizerLogo ? [e.organizerLogo] : []), ...e.partnerLogos].slice(0, 5).map((u) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={u} src={u} alt="" className="h-8 w-auto max-w-[5.5rem] rounded-lg bg-white/90 object-contain p-1 shadow-lg md:h-11 md:max-w-[7rem] md:p-1.5" />)}
          </div>
        )}
        <div className="flex min-h-[calc(100svh-4rem)] flex-col justify-end gap-6 px-0 pb-8 pt-20 md:pb-12 md:pt-24">
          <div className="flex flex-wrap items-center gap-2">
            {e.category[l] && <span className="rounded-full bg-lemon px-3 py-1 text-xs font-black uppercase tracking-widest text-ink">{e.category[l]}</span>}
            {e.priceMin !== null && <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-black backdrop-blur">{x.from} {Number(e.priceMin).toLocaleString("en-US")} EGP</span>}
          </div>
          <h1 className="max-w-4xl font-display text-4xl font-black leading-[1.05] md:text-7xl">{e.title[l]}</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm font-bold md:text-base">
            <span className="inline-flex items-center gap-2 rounded-full bg-black/40 px-4 py-2 backdrop-blur"><Icon n="calendar" className="h-4 w-4 text-lemon" />{fmt(e.date, l)}</span>
            {e.venue[l] && <span className="inline-flex items-center gap-2 rounded-full bg-black/40 px-4 py-2 backdrop-blur"><Icon n="pin" className="h-4 w-4 text-lemon" />{e.venue[l]}</span>}
            {e.doorsAt && <span className="inline-flex items-center gap-2 rounded-full bg-black/40 px-4 py-2 backdrop-blur"><Icon n="clock" className="h-4 w-4 text-lemon" />{b.doors}: {fmt(e.doorsAt, l)}</span>}
          </div>
          {booking && e.salesOpen && views.length > 0 && <div><a href="#tickets" className="inline-flex items-center gap-2 rounded-full bg-pink px-8 py-3.5 text-lg font-black shadow-lg shadow-pink/30 transition hover:scale-105"><Icon n="ticket" className="h-5 w-5" />{b.reserve}</a></div>}
        </div>
        </div>
      </header>

      {e.partnerLogos.length > 0 && <BrandWall className="mt-6" size="md" l={l} title={l === "ar" ? "بالتعاون مع" : "In collaboration with"} brands={e.partnerLogos.map((u) => ({ company: "", logo: u }))} />}

      <WideBanner slot="top" l={l} />

      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0 space-y-2">
      {(e.organizer || e.desc[l]) && (
        <Reveal as="section" className="mt-10 rounded-3xl border border-white/10 bg-white/[0.03] p-6 md:p-8">
          {e.organizer && <div className="mb-6 border-b border-white/10 pb-6"><p className="mb-3 flex items-center gap-2 text-sm font-bold text-white/50"><Icon n="building" className="h-4 w-4" />{x.organizer}</p>
            {(() => { const inner = <>{e.organizerLogo ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={e.organizerLogo} alt="" className="h-12 w-12 rounded-xl bg-white object-contain p-1" /> : <span className="grid h-12 w-12 place-items-center rounded-xl bg-white/10"><Icon n="building" className="h-6 w-6" /></span>}<span className="font-black">{e.organizer[l]}</span></>;
              const c = "inline-flex items-center gap-3 rounded-2xl bg-white/10 py-2 pe-5 ps-2";
              return e.organizerUrl ? <a href={e.organizerUrl} target="_blank" rel="noopener noreferrer" className={`${c} transition hover:bg-white/15`}>{inner}</a> : <span className={c}>{inner}</span>; })()}</div>}
          {e.desc[l] && <><h2 className="mb-3 font-display text-2xl font-black">{b.about}</h2><p className="max-w-3xl whitespace-pre-line text-lg leading-relaxed text-white/80">{e.desc[l]}</p></>}
        </Reveal>
      )}

      {photos.length > 1 && (
        <section className="mt-10"><h2 className="mb-3 font-display text-2xl font-black">{b.gallery}</h2>
          <div className="flex snap-x gap-3 overflow-x-auto pb-2">
            {photos.map((u) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={u} src={u} alt="" loading="lazy" className="h-56 w-80 shrink-0 snap-start rounded-2xl object-cover" />)}
          </div></section>
      )}

        </div>
        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-3xl border border-white/10 bg-white/[0.05] p-5 backdrop-blur">
            <p className="text-xs font-black uppercase tracking-[0.3em] text-lemon">{l === "ar" ? "تفاصيل الفعالية" : "Event details"}</p>
            <dl className="mt-4 space-y-4 text-sm">
              <div className="flex gap-3"><Icon n="calendar" className="mt-0.5 h-5 w-5 shrink-0 text-turq" /><div><dt className="text-white/50">{d.detail.when}</dt><dd className="font-black">{fmt(e.date, l)}</dd></div></div>
              {e.doorsAt && <div className="flex gap-3"><Icon n="clock" className="mt-0.5 h-5 w-5 shrink-0 text-turq" /><div><dt className="text-white/50">{b.doors}</dt><dd className="font-black">{fmt(e.doorsAt, l)}</dd></div></div>}
              <div className="flex gap-3"><Icon n="pin" className="mt-0.5 h-5 w-5 shrink-0 text-turq" /><div><dt className="text-white/50">{d.detail.where}</dt><dd className="font-black">{e.venue[l] || "—"}</dd>{e.mapUrl && <a href={e.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-bold text-turq hover:underline">{b.openMaps} →</a>}</div></div>
            </dl>
            {booking && e.salesOpen && views.length > 0 && <a href="#tickets" className="mt-5 flex items-center justify-center gap-2 rounded-full bg-pink py-3 font-black"><Icon n="ticket" className="h-5 w-5" />{b.reserve}{e.priceMin !== null ? ` · ${x.from} ${Number(e.priceMin).toLocaleString("en-US")}` : ""}</a>}
            <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-4">
              <ShareButton title={e.title[l]} label={x.share} done={x.copied} />
              <a href={gcal} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white/25 px-3 py-2 text-xs font-bold hover:border-lemon"><Icon n="calendar" className="h-4 w-4" />{x.google}</a>
              <a href={`/api/ics/${e.slug}`} className="inline-flex items-center gap-2 rounded-full border border-white/25 px-3 py-2 text-xs font-bold hover:border-lemon"><Icon n="download" className="h-4 w-4" />{x.ics}</a>
            </div>
          </div>
        </aside>
      </div>

      <section id="tickets" className="mt-12">
        <h2 className="mb-4 flex items-center gap-3 font-display text-2xl font-black"><Icon n="ticket" className="h-7 w-7 text-pink" />{b.tickets}</h2>
        {e.bookingMode === "external" && e.ticketUrl && <a href={e.ticketUrl} className="inline-block rounded-full bg-lemon px-8 py-3 font-black text-ink">{b.external}</a>}
        {booking && !e.salesOpen && <p className="text-white/60">{e.salesStart && new Date(e.salesStart) > new Date() ? `${x.opensOn} ${fmt(e.salesStart, l)}` : x.salesEnded}</p>}
        {booking && e.salesOpen && views.length === 0 && <p className="text-white/60">{b.comingSoon}</p>}
        {booking && e.salesOpen && views.length > 0 && (
          <BookingForm layout={{ stage: e.planStageSide as "top", entrance: e.planEntranceSide as "top" }} brands={[...new Set([...e.partnerLogos, ...(await getActiveSponsors()).map((z) => z.logo)])].slice(0, 8)} notice={(l === "ar" ? e.notice.ar : e.notice.en) || e.notice.en || e.notice.ar || null} slug={e.slug} locale={l} tiers={views} methods={methods} fee={e.fee} t={b as unknown as Record<string, string>} errors={b.errors} me={me ? { name: me.name, email: me.email, phone: me.phone, balance: me.balance, points: me.points } : null} acc={str(l).acc as unknown as Record<string, string>} auth={auth} />
        )}
        {e.bookingMode === "none" && wa && <a href={`https://wa.me/${wa}?text=${msg}`} className="inline-flex items-center gap-2 rounded-full bg-pink px-6 py-3 font-black"><Icon n="send" className="h-5 w-5" />{d.detail.book}</a>}
      </section>

      {(e.venue[l] || e.mapUrl || e.facilities.length > 0) && (
        <Reveal as="section" className="mt-12 rounded-3xl border border-white/10 bg-white/[0.03] p-6 md:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div><p className="text-sm font-bold text-turq">{x.venueFacilities}</p><h2 className="mt-1 font-display text-2xl font-black">{e.venue[l]}</h2></div>
            {e.mapUrl && <a href={e.mapUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-white/10 px-5 py-3 font-bold text-turq hover:bg-white/15"><Icon n="send" className="h-5 w-5" />{b.openMaps}</a>}
          </div>
          {e.facilities.length > 0 && <div className="mt-6 grid gap-3 border-t border-white/10 pt-6 sm:grid-cols-2 lg:grid-cols-4">{e.facilities.map((k) => { const f = FACILITIES.find((z) => z.key === k); return f ? <span key={k} className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-3 font-bold"><Icon n={f.icon} className="h-5 w-5 text-turq" />{f[l]}</span> : null; })}</div>}
        </Reveal>
      )}

      {rules.length > 0 && (
        <Reveal as="section" className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-6 md:p-8">
          <h2 className="mb-4 flex items-center gap-3 font-display text-2xl font-black"><Icon n="shield" className="h-7 w-7 text-turq" />{x.entry}</h2>
          <ul className="space-y-3">{rules.map((r) => <li key={r} className="flex items-start gap-3 text-white/80"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-turq" />{r}</li>)}</ul>
        </Reveal>
      )}
      {booking && e.salesOpen && views.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-ink/90 p-3 backdrop-blur md:hidden">
          <a href="#tickets" className="flex items-center justify-center gap-2 rounded-full bg-pink py-3 font-black"><Icon n="ticket" className="h-5 w-5" />{b.reserve}{e.priceMin !== null ? ` · ${x.from} ${Number(e.priceMin).toLocaleString("en-US")}` : ""}</a>
        </div>
      )}
      <span className="hidden">{PAY_METHODS.length}</span>
    </article>
  );
}
