import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { str } from "@/lib/strings";
import { getCustomer } from "@/lib/customer";
import { q } from "@/lib/db";
import { money } from "@/lib/pay";
import { fmt } from "@/components/ui";
import { Qr } from "@/components/Qr";
import { fawaterkEnabled } from "@/lib/fawaterk";
import { ProfileForm, TopupForm, TransferForm } from "@/components/CustomerForms";
import { Icon } from "@/components/Icon";
import { getSettings } from "@/lib/content";
import { Confirm } from "@/components/AdminForms";
import { cancelMyOrder, logoutCustomer } from "../../customer-actions";

export const metadata = { robots: { index: false, follow: false } };
type Tk = { seat_label: string | null; id: number; code: string; tier_name: string; title_en: string; title_ar: string | null; starts_at: string; can_transfer: number; upcoming: number };
type Od = { id: number; code: string; status: string; total: number; title_en: string; title_ar: string | null; starts_at: string; can_cancel: number };

export default async function Account({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const me = await getCustomer();
  if (!me) redirect(`/${l}/login?next=${encodeURIComponent(`/${l}/account`)}`);
  const sp = await searchParams;
  const t = str(l).acc, errs = t.errors as Record<string, string>;
  const title = (r: { title_en: string; title_ar: string | null }) => (l === "ar" && r.title_ar) || r.title_en;
  const tickets = await q<Tk>(`SELECT t.id,t.code,t.tier_name,t.seat_label,e.title_en,e.title_ar,e.starts_at,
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
  const acctNo = 100000 + me.id, wa = (await getSettings()).whatsapp;
  const menu = [["ticket", t.myTickets, "#tickets", ""], ["file", t.myOrders, "#orders", ""], ["wallet", t.walletLoyalty, "#wallet", money(me.balance, l)], ["card", t.nfcCard, "#nfc", me.nfc_uid ? t.linked : t.requestCard]] as const;
  const uid = me.nfc_uid ? (me.nfc_uid.match(/.{1,4}/g) ?? []).join(" ") : "";
  const cardMsg = encodeURIComponent(`${t.contactForCard} — ${t.yourAccountNo}: ${acctNo}`);
  return (
    <section className="py-10">
      <div className="rounded-3xl bg-gradient-to-br from-pink to-pink/60 p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-5">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-white/20 font-display text-3xl font-black">{me.name.slice(0, 1).toUpperCase()}</div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-black md:text-3xl">{me.name}</h1>
            <p className="truncate text-sm font-bold opacity-90" dir="ltr">{me.email}</p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm font-bold opacity-90">{t.accountNo}: <span dir="ltr" className="font-mono">{acctNo}</span>{me.verified && <span className="inline-flex items-center gap-1 rounded-full bg-black/20 px-2 py-0.5 text-xs"><Icon n="check" className="h-3 w-3" />{t.verifiedBadge}</span>}</p>
          </div>
          <div className="flex gap-3">
            <div className="rounded-2xl bg-black/20 px-4 py-2"><p className="text-xs font-bold opacity-80">{t.wallet}</p><p className="text-lg font-black">{money(me.balance, l)}</p></div>
            <div className="rounded-2xl bg-black/20 px-4 py-2"><p className="text-xs font-bold opacity-80">{t.points}</p><p className="text-lg font-black">{me.points}</p></div>
          </div>
        </div>
      </div>
      {sp.cancelled && <p className="mt-4 rounded-xl bg-turq p-3 font-bold text-ink">{t.msgCancelled}</p>}
      {sp.transferred && <p className="mt-4 rounded-xl bg-turq p-3 font-bold text-ink">{t.msgTransferred} {sp.transferred}</p>}
      {sp.err && <p className="mt-4 rounded-xl bg-pink/20 p-3 font-bold text-pink">{errs[sp.err] ?? errs.INVALID}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <div className={`${card} lg:col-span-3`}>
          <h2 className="font-display text-xl font-black">{t.editProfile}</h2>
          <p className="mb-5 mt-1 text-sm text-white/50">{t.editHint}</p>
          <ProfileForm locale={l} me={{ name: me.name, phone: me.phone, email: me.email }} t={t as unknown as Record<string, string>} errors={errs} />
        </div>
        <div className="space-y-4 lg:col-span-2">
          <div className={`${card} !p-2`}>
            {menu.map(([ic, label, href, hint]) => (
              <a key={href} href={href} className="flex items-center gap-3 rounded-xl p-3 hover:bg-white/5">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-turq"><Icon n={ic} /></span>
                <span className="flex-1 font-bold">{label}</span>
                {hint && <span className="text-xs font-bold text-turq">{hint}</span>}
                <Icon n={l === "ar" ? "chevronL" : "chevron"} className="h-4 w-4 text-white/40" />
              </a>
            ))}
            {wa && <a href={`https://wa.me/${wa}`} className="flex items-center gap-3 rounded-xl p-3 hover:bg-white/5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-turq"><Icon n="headset" /></span><span className="flex-1 font-bold">{t.support}</span><Icon n={l === "ar" ? "chevronL" : "chevron"} className="h-4 w-4 text-white/40" /></a>}
          </div>
          <div className={`${card} !p-2`}>
            <Link href={`/${l === "ar" ? "en" : "ar"}/account`} className="flex items-center gap-3 rounded-xl p-3 hover:bg-white/5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-turq"><Icon n="globe" /></span><span className="flex-1 font-bold">{t.language}</span><span className="rounded-full bg-turq/15 px-3 py-1 text-xs font-bold text-turq">{l === "ar" ? "العربية" : "English"}</span></Link>
            <form action={logoutCustomer.bind(null, l)}><button className="flex w-full items-center gap-3 rounded-xl p-3 text-start hover:bg-white/5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-pink/15 text-pink"><Icon n="logout" /></span><span className="flex-1 font-bold text-pink">{t.logoutBtn}</span></button></form>
          </div>
        </div>
      </div>

      <h2 id="tickets" className="mb-4 mt-12 scroll-mt-24 font-display text-2xl font-black">{t.upcoming}</h2>
      {upcoming.length === 0 && <p className="text-white/50">{t.noTickets}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {upcoming.map((k) => (
          <div key={k.id} className={card}>
            <div className="flex items-center gap-4">
              <Qr code={k.code} size={120} />
              <div className="min-w-0"><p className="font-black">{title(k)}</p><p className="text-sm text-white/60">{fmt(k.starts_at.replace(" ", "T"), l)}</p><p className="mt-1 text-sm font-bold text-lemon">{k.tier_name}{k.seat_label ? ` · ${t.seat} ${k.seat_label}` : ""}</p><p className="font-mono text-xs text-white/40" dir="ltr">{k.code}</p></div>
            </div>
            {k.can_transfer ? <TransferForm locale={l} ticketId={k.id} t={t as unknown as Record<string, string>} errors={errs} /> : null}
          </div>
        ))}
      </div>
      {past.length > 0 && <><h2 className="mb-3 mt-10 font-black">{t.past}</h2><ul className="space-y-1 text-sm text-white/60">{past.map((k) => <li key={k.id}>{title(k)} · {k.tier_name} · {fmt(k.starts_at.replace(" ", "T"), l)}</li>)}</ul></>}

      <h2 id="orders" className="mb-4 mt-12 scroll-mt-24 font-display text-2xl font-black">{t.orders}</h2>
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

      <div id="wallet" className="mt-12 grid scroll-mt-24 gap-8 md:grid-cols-2">
        <div><h2 className="mb-1 font-black">{t.walletTx}</h2>{sp.topup && <p className="mb-2 rounded-xl bg-turq p-3 text-sm font-bold text-ink">{t.msgTopup}</p>}{fawaterkEnabled() && <div className="mb-4 rounded-2xl border border-white/10 p-4"><p className="text-sm font-black">{t.topupTitle}</p><TopupForm locale={l} t={t as unknown as Record<string, string>} errors={errs} /></div>}<p className="mb-3 text-xs text-white/40">{t.pointsHint}</p>{wtx.length === 0 ? <p className="text-sm text-white/40">{t.none}</p> : <ul className="space-y-1 text-sm">{wtx.map((x, i) => <li key={i} className="flex justify-between gap-3"><span className="text-white/70">{(t.tx as Record<string, string>)[x.type]} <span className="text-white/30">· {x.created_at.slice(0, 10)}</span></span><b className={Number(x.amount) < 0 ? "text-pink" : "text-turq"} dir="ltr">{Number(x.amount) > 0 ? "+" : ""}{Number(x.amount)}</b></li>)}</ul>}</div>
        <div><h2 className="mb-3 font-black">{t.pointsTx}</h2>{ptx.length === 0 ? <p className="text-sm text-white/40">{t.none}</p> : <ul className="space-y-1 text-sm">{ptx.map((x, i) => <li key={i} className="flex justify-between gap-3"><span className="text-white/70">{(t.pt as Record<string, string>)[x.reason] ?? x.reason} <span className="text-white/30">· {x.created_at.slice(0, 10)}</span></span><b className={x.points < 0 ? "text-pink" : "text-turq"} dir="ltr">{x.points > 0 ? "+" : ""}{x.points}</b></li>)}</ul>}</div>
      </div>

      <div id="nfc" className="mt-14 scroll-mt-24">
        <h2 className="font-display text-2xl font-black">{t.nfcTitle}</h2>
        <p className="mb-5 text-white/60">{t.nfcSub}</p>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-turq/80 via-turq/50 to-pink/70 p-7 text-ink md:p-10">
          <div className="flex items-start justify-between"><Icon n="nfc" className="h-9 w-9" /><span className="flex items-center gap-2 font-display text-sm font-black tracking-widest" dir="ltr">NOTCH NFC PASS <Icon n="card" className="h-6 w-6" /></span></div>
          <p className="mt-8 text-sm font-bold opacity-80">{t.cardUid}</p>
          <p className="mt-1 font-mono text-2xl font-black tracking-[0.2em] md:text-3xl" dir="ltr">{uid || "---- ---- ----"}</p>
          <div className="mt-8 flex items-end justify-between"><span className="rounded-full bg-black/25 px-4 py-1.5 text-sm font-black text-white">{me.nfc_uid ? t.linked : t.unlinked}</span><div className="text-end"><p className="text-xs font-bold opacity-70">{t.cardHolder}</p><p className="font-black">{me.name}</p></div></div>
        </div>
        <div className={`${card} mt-4 flex flex-wrap items-center justify-between gap-4`}>
          <div><p className="text-sm font-bold text-white/60">{t.yourAccountNo}</p><p className="font-mono text-3xl font-black text-turq" dir="ltr">{acctNo}</p></div>
          {!me.nfc_uid && wa && <a href={`https://wa.me/${wa}?text=${cardMsg}`} className="inline-flex items-center gap-2 rounded-full bg-pink px-6 py-3 font-black"><Icon n="headset" className="h-5 w-5" />{t.contactForCard}</a>}
          <p className="w-full text-sm text-white/50">{t.nfcHow}</p>
        </div>
      </div>
    </section>
  );
}
