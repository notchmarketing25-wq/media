import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { getEvent } from "@/lib/content";
import { run } from "@/lib/db";
import { headers } from "next/headers";
import { loadBooking } from "@/lib/bookingData";
import { BookingForm } from "@/components/BookingForm";
import { Icon } from "@/components/Icon";
import { fmt } from "@/components/ui";
import { str } from "@/lib/strings";

export const metadata = { robots: { index: false } };

// صفحة الحجز: اختيار مكان الترابيزة/الكراسي + تسجيل الدخول + الدفع (checkout)
export default async function BookPage({ params, searchParams }: { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<{ tier?: string }> }) {
  const { locale: l, slug } = await params;
  const sp = await searchParams;
  const e = await getEvent(slug);
  if (!isLocale(l) || !e) notFound();
  const booking = e.bookingMode === "manual" || e.bookingMode === "online";
  if (!booking || !e.salesOpen) redirect(`/${l}/events/${slug}`);
  if (!/bot|crawl|spider|preview|facebookexternalhit|slurp|monitor|curl|wget/i.test((await headers()).get("user-agent") || "bot")) await run("UPDATE events SET book_views=book_views+1 WHERE id=?", [e.id]).catch(() => {});
  const { b, views, methods, me, auth, brands, payInfo, allowBalance } = await loadBooking(l, e);
  if (views.length === 0) redirect(`/${l}/events/${slug}`);
  const x = str(l).ev;
  const tier = Number(sp.tier) || undefined;
  const steps = [x.stepSeat, x.stepLogin, x.stepPay];
  return (
    <section className="relative mx-[calc(50%-50vw)] px-4 py-8 lg:px-8"><div className="mx-auto max-w-[96rem]">
      <Link href={`/${l}/events/${slug}#tickets`} className="inline-flex items-center gap-1 text-sm font-bold text-turq"><Icon n={l === "ar" ? "arrow" : "chevronL"} className="h-4 w-4" />{x.back2}</Link>
      <header className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.3em] text-lemon">{x.bookTitle}</p>
          <h1 className="mt-1 font-display text-3xl font-black md:text-4xl">{e.title[l]}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-bold text-white/60"><span className="inline-flex items-center gap-1.5"><Icon n="calendar" className="h-4 w-4 text-turq" />{fmt(e.date, l)}</span>{e.venue[l] && <span className="inline-flex items-center gap-1.5"><Icon n="pin" className="h-4 w-4 text-turq" />{e.venue[l]}</span>}</p>
        </div>
        <ol className="flex items-center gap-2 text-xs font-black">{steps.map((s, i) => <li key={s} className="flex items-center gap-2"><span className={`grid h-6 w-6 place-items-center rounded-full ${i === 0 ? "bg-lemon text-ink" : "bg-white/10 text-white/60"}`}>{i + 1}</span><span className={i === 0 ? "" : "text-white/60"}>{s}</span>{i < 2 && <i className="h-px w-5 bg-white/20" />}</li>)}</ol>
      </header>
      <div className="mt-6">
        <BookingForm allowBalance={allowBalance} payInfo={payInfo} event={{ title: e.title[l], image: e.image, date: fmt(e.date, l), venue: e.venue[l] }} initialTier={tier} layout={{ stage: e.planStageSide as "top", entrance: e.planEntranceSide as "top" }} brands={brands} notice={(l === "ar" ? e.notice.ar : e.notice.en) || e.notice.en || e.notice.ar || null} slug={e.slug} locale={l} tiers={views} methods={methods} fee={e.fee} t={b as unknown as Record<string, string>} errors={b.errors} me={me ? { name: me.name, email: me.email, phone: me.phone, balance: me.balance, points: me.points } : null} acc={str(l).acc as unknown as Record<string, string>} auth={auth} />
      </div>
    </div></section>
  );
}
