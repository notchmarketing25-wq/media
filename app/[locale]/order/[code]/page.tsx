import { notFound } from "next/navigation";
import { isLocale, t } from "@/lib/i18n";
import { one, q } from "@/lib/db";
import { getSettings } from "@/lib/content";
import { money, payLabel } from "@/lib/pay";
import { fmt } from "@/components/ui";
import { str } from "@/lib/strings";
import { Icon } from "@/components/Icon";
import { TicketCard } from "@/components/TicketCard";
import { AutoRefresh } from "@/components/AutoRefresh";
import { cfg } from "@/lib/cfg";
import { payDetails } from "@/lib/pay";
import { PayDetailsCard } from "@/components/PayDetailsCard";
import { ProofUpload } from "@/components/ProofUpload";

export const metadata = { robots: { index: false, follow: false } };

type O = { proof_url: string | null; discount: number; id: number; code: string; status: string; name: string; payment_method: string; total: number; fee: number; hold_expires_at: string; title_en: string; title_ar: string | null; starts_at: string; venue_en: string | null; venue_ar: string | null; doors_at: string | null; booking_notice_en: string | null; booking_notice_ar: string | null; payment_info_en: string | null; payment_info_ar: string | null };

export default async function OrderPage({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale: l, code } = await params;
  if (!isLocale(l)) notFound();
  const d = t(l), o8 = d.order;
  const o = await one<O>("SELECT o.*, e.doors_at, e.booking_notice_en, e.booking_notice_ar, e.title_en,e.title_ar,e.starts_at,e.venue_en,e.venue_ar,e.payment_info_en,e.payment_info_ar FROM orders o JOIN events e ON e.id=o.event_id WHERE o.code=?", [code.toUpperCase()]);
  if (!o) return <p className="py-24 text-center text-white/60">{o8.notFound}</p>;
  const expired = o.status === "pending" && new Date(o.hold_expires_at.replace(" ", "T") + "Z") < new Date();
  const status = expired ? "expired" : o.status;
  const items = await q<{ tier_name: string; qty: number; unit_price: number }>("SELECT tier_name,qty,unit_price FROM order_items WHERE order_id=?", [o.id]);
  const tickets = status === "paid" ? await q<{ code: string; tier_name: string; voided: number; seat_label: string | null }>("SELECT code,tier_name,voided,seat_label FROM tickets WHERE order_id=? AND voided=0", [o.id]) : [];
  const wa = (await getSettings()).whatsapp;
  const info = (l === "ar" ? o.payment_info_ar : o.payment_info_en) || o.payment_info_en || o.payment_info_ar;
  const online = o.payment_method === "fawaterk";
  const det = payDetails(await cfg(), l)[o.payment_method];
  const o8s = o8 as unknown as Record<string, string>;
  const title = (l === "ar" && o.title_ar) || o.title_en;
  const proof = encodeURIComponent(`${o.code} — ${title}`);
  const tone = status === "paid" ? "bg-turq text-ink" : status === "pending" ? "bg-lemon text-ink" : "bg-pink";
  return (
    <section className="mx-auto max-w-3xl py-12">
      {status === "pending" && online && <AutoRefresh />}
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-lemon">{o8.title}</p>
      <h1 className="mt-2 font-display text-3xl font-black md:text-4xl">{title}</h1>
      <p className="mt-1 text-white/60">{fmt(o.starts_at.replace(" ", "T"), l)} · {(l === "ar" && o.venue_ar) || o.venue_en}</p>
      <div className={`${tone} mt-6 rounded-2xl p-5`}><p className="text-xl font-black">{(o8.status as Record<string, string>)[status]}</p>
        <p className="mt-1 text-sm font-bold opacity-80">{o8.code}: <span dir="ltr" className="font-mono text-base">{o.code}</span></p></div>

      <div className="mt-6 rounded-2xl border border-white/10 p-5 text-sm">
        {items.map((i, k) => <p key={k} className="flex justify-between py-0.5"><span>{i.tier_name} × {i.qty}</span><span>{money(i.unit_price * i.qty, l)}</span></p>)}
        {Number(o.discount) > 0 && <p className="flex justify-between py-0.5 text-turq"><span>{str(l).acc.points}</span><span>− {money(o.discount, l)}</span></p>}
        {Number(o.fee) > 0 && <p className="flex justify-between py-0.5 text-white/60"><span>{d.book.fee}</span><span>{money(o.fee, l)}</span></p>}
        <p className="mt-2 flex justify-between border-t border-white/10 pt-2 text-lg font-black"><span>{d.book.total}</span><span>{money(o.total, l)}</span></p>
      </div>

      {(() => { const nt = (l === "ar" ? o.booking_notice_ar : o.booking_notice_en) || o.booking_notice_en || o.booking_notice_ar; return nt ? <div className="mt-6 rounded-2xl border border-lemon/40 bg-lemon/5 p-5"><p className="flex items-center gap-2 font-black text-lemon"><Icon n="info" className="h-5 w-5" />{d.book.noticeTitle}</p><p className="mt-2 whitespace-pre-line text-sm text-white/80">{nt}</p></div> : null; })()}
      {status === "pending" && !online && (
        <div className="mt-6 rounded-2xl border border-lemon/40 bg-lemon/5 p-5">
          <h2 className="font-black text-lemon">{o8.howToPay}: {payLabel(o.payment_method, l)}</h2>
          {det && <div className="mt-3"><PayDetailsCard d={det} title={payLabel(o.payment_method, l)} labels={{ open: o8s.payOpen, copy: o8s.payCopy, copied: o8s.payCopied, holder: o8s.payHolder, account: o8s.payAccount }} /></div>}
          {info && <p className="mt-2 whitespace-pre-line">{info}</p>}
          <p className="mt-3 text-sm text-white/70">{o8.afterPay}</p>
          <p className="mt-1 text-xs text-white/40">{o8.holdUntil}: {fmt(o.hold_expires_at.replace(" ", "T"), l)}</p>
          {o.payment_method !== "cash" && <ProofUpload code={o.code} current={o.proof_url} t={o8s} />}
          {wa && <a href={`https://wa.me/${wa}?text=${proof}`} className="mt-4 inline-block rounded-full bg-pink px-6 py-2.5 font-black">{o8.sendProof}</a>}
        </div>
      )}
      {status === "pending" && online && <p className="mt-6 text-white/60">{o8.checking}</p>}

      {tickets.length > 0 && (
        <div className="mt-8">
          <h2 className="font-display text-2xl font-black">{o8.yourTickets}</h2>
          <p className="mb-4 text-sm text-white/50">{o8.showAtDoor}</p>
          <div className="grid gap-6">
            {tickets.map((tk, i) => {
              const sd = new Date(o.starts_at.replace(" ", "T")), loc = l === "ar" ? "ar-EG" : "en-GB";
              return <TicketCard key={tk.code} code={tk.code} tier={tk.tier_name} holder={o.name} seat={tk.seat_label} title={title} orderCode={o.code} index={i + 1} total={tickets.length} locale={l as "ar" | "en"}
                date={sd.toLocaleDateString(loc, { dateStyle: "medium" })} time={sd.toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" })}
                doors={o.doors_at ? new Date(o.doors_at.replace(" ", "T")).toLocaleTimeString(loc, { hour: "2-digit", minute: "2-digit" }) : null} venue={(l === "ar" && o.venue_ar) || o.venue_en} />;
            })}
          </div>
        </div>
      )}
      <p className="mt-8 text-xs text-white/40">{o8.bookmark}</p>
    </section>
  );
}
