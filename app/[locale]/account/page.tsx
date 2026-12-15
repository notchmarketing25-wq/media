import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { str } from "@/lib/strings";
import { getCustomer } from "@/lib/customer";
import { q } from "@/lib/db";
import { money } from "@/lib/pay";
import { fmt } from "@/components/ui";
import { Qr } from "@/components/Qr";
import { TransferForm } from "@/components/CustomerForms";
import { Confirm } from "@/components/AdminForms";
import { cancelMyOrder, logoutCustomer } from "../../customer-actions";

export const metadata = { robots: { index: false, follow: false } };
type Tk = { id: number; code: string; tier_name: string; title_en: string; title_ar: string | null; starts_at: string; can_transfer: number; upcoming: number };
type Od = { id: number; code: string; status: string; total: number; title_en: string; title_ar: string | null; starts_at: string; can_cancel: number };

export default async function Account({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const me = await getCustomer();
  if (!me) redirect(`/${l}/login?next=${encodeURIComponent(`/${l}/account`)}`);
  const sp = await searchParams;
  const t = str(l).acc, errs = t.errors as Record<string, string>;
  const title = (r: { title_en: string; title_ar: string | null }) => (l === "ar" && r.title_ar) || r.title_en;
  const tickets = await q<Tk>(`SELECT t.id,t.code,t.tier_name,e.title_en,e.title_ar,e.starts_at,
      (e.allow_transfer=1 AND e.starts_at > NOW() + INTERVAL e.transfer_hours HOUR AND t.checked_in_at IS NULL) can_transfer, (e.starts_at >= NOW() - INTERVAL 1 DAY) upcoming
    FROM tickets t JOIN orders o ON o.id=t.order_id JOIN events e ON e.id=o.event_id WHERE t.customer_id=? AND t.voided=0 ORDER BY e.starts_at DESC`, [me.id]);
  const orders = await q<Od>(`SELECT o.id,o.code,o.status,o.total,e.title_en,e.title_ar,e.starts_at,
      (o.status='paid' AND e.allow_self_cancel=1 AND e.starts_at > NOW() + INTERVAL e.cancel_hours HOUR
        AND NOT EXISTS (SELECT 1 FROM ticket_transfers tt JOIN tickets tk ON tk.id=tt.ticket_id WHERE tk.order_id=o.id)
        AND NOT EXISTS (SELECT 1 FROM tickets tk WHERE tk.order_id=o.id AND tk.checked_in_at IS NOT NULL)) can_cancel
    FROM orders o JOIN events e ON e.id=o.event_id WHERE o.customer_id=? ORDER BY o.id DESC LIMIT 50`, [me.id]);
  const wtx = await q<{ type: string; amount: number; note: string; created_at: string }>("SELECT type,amount,note,created_at FROM wallet_transactions WHERE customer_id=? ORDER BY id DESC LIMIT 20", [me.id]);
  const ptx = await q<{ points: number; reason: string; created_at: string }>("SELECT points,reason,created_at FROM loyalty_ledger WHERE customer_id=? ORDER BY id DESC LIMIT 20", [me.id]);
  const upcoming = tickets.filter((x) => x.upcoming), past = tickets.filter((x) => !x.upcoming);
  const card = "rounded-2xl border border-white/10 bg-white/[0.03] p-5";
  return (
    <section className="py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-black">{t.hello}, {me.name}</h1>
        <form action={logoutCustomer.bind(null, l)}><button className="text-sm font-bold text-pink">{t.logout}</button></form>
      </div>
      {sp.cancelled && <p className="mt-4 rounded-xl bg-turq p-3 font-bold text-ink">{t.msgCancelled}</p>}
      {sp.transferred && <p className="mt-4 rounded-xl bg-turq p-3 font-bold text-ink">{t.msgTransferred} {sp.transferred}</p>}
      {sp.err && <p className="mt-4 rounded-xl bg-pink/20 p-3 font-bold text-pink">{errs[sp.err] ?? errs.INVALID}</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className={`${card} !bg-pink`}><p className="text-sm font-bold opacity-80">{t.wallet}</p><p className="text-3xl font-black">{money(me.balance, l)}</p></div>
        <div className={`${card} !bg-lemon text-ink`}><p className="text-sm font-bold opacity-80">{t.points}</p><p className="text-3xl font-black">{me.points}</p><p className="text-xs font-bold opacity-70">{t.pointsHint}</p></div>
      </div>

      <h2 className="mb-4 mt-12 font-display text-2xl font-black">{t.upcoming}</h2>
      {upcoming.length === 0 && <p className="text-white/50">{t.noTickets}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {upcoming.map((k) => (
          <div key={k.id} className={card}>
            <div className="flex items-center gap-4">
              <Qr code={k.code} size={120} />
              <div className="min-w-0"><p className="font-black">{title(k)}</p><p className="text-sm text-white/60">{fmt(k.starts_at.replace(" ", "T"), l)}</p><p className="mt-1 text-sm font-bold text-lemon">{k.tier_name}</p><p className="font-mono text-xs text-white/40" dir="ltr">{k.code}</p></div>
            </div>
            {k.can_transfer ? <TransferForm locale={l} ticketId={k.id} t={t as unknown as Record<string, string>} errors={errs} /> : null}
          </div>
        ))}
      </div>
      {past.length > 0 && <><h2 className="mb-3 mt-10 font-black">{t.past}</h2><ul className="space-y-1 text-sm text-white/60">{past.map((k) => <li key={k.id}>{title(k)} · {k.tier_name} · {fmt(k.starts_at.replace(" ", "T"), l)}</li>)}</ul></>}

      <h2 className="mb-4 mt-12 font-display text-2xl font-black">{t.orders}</h2>
      {orders.length === 0 && <p className="text-white/50">{t.noOrders}</p>}
      <div className="space-y-3">
        {orders.map((o) => (
          <div key={o.id} className={`${card} flex flex-wrap items-center gap-4`}>
            <div className="min-w-0 flex-1"><p className="font-black">{title(o)}</p><p className="text-sm text-white/50">{o.status} · {money(o.total, l)} · <span dir="ltr" className="font-mono">{o.code}</span></p></div>
            <Link href={`/${l}/order/${o.code}`} className="text-sm font-bold text-turq">{t.viewOrder}</Link>
            {o.can_cancel ? <Confirm action={cancelMyOrder.bind(null, l, o.id)} label={t.cancel} message={t.cancelConfirm} /> : null}
          </div>
        ))}
      </div>

      <div className="mt-12 grid gap-8 md:grid-cols-2">
        <div><h2 className="mb-3 font-black">{t.walletTx}</h2>{wtx.length === 0 ? <p className="text-sm text-white/40">{t.none}</p> : <ul className="space-y-1 text-sm">{wtx.map((x, i) => <li key={i} className="flex justify-between gap-3"><span className="text-white/70">{(t.tx as Record<string, string>)[x.type]} <span className="text-white/30">· {x.created_at.slice(0, 10)}</span></span><b className={Number(x.amount) < 0 ? "text-pink" : "text-turq"} dir="ltr">{Number(x.amount) > 0 ? "+" : ""}{Number(x.amount)}</b></li>)}</ul>}</div>
        <div><h2 className="mb-3 font-black">{t.pointsTx}</h2>{ptx.length === 0 ? <p className="text-sm text-white/40">{t.none}</p> : <ul className="space-y-1 text-sm">{ptx.map((x, i) => <li key={i} className="flex justify-between gap-3"><span className="text-white/70">{(t.pt as Record<string, string>)[x.reason] ?? x.reason} <span className="text-white/30">· {x.created_at.slice(0, 10)}</span></span><b className={x.points < 0 ? "text-pink" : "text-turq"} dir="ltr">{x.points > 0 ? "+" : ""}{x.points}</b></li>)}</ul>}</div>
      </div>
    </section>
  );
}
