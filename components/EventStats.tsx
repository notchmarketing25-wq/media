import { q, one } from "@/lib/db";

const n = (v: unknown) => Number(v ?? 0);
// إحصائيات فعالية: مشاهدات، زيارات صفحة الحجز، الطلبات، العملاء، الإيراد، وأداء كل فئة
export async function EventStats({ eventId }: { eventId: number }) {
  const ev = await one<{ views: number; book_views: number }>("SELECT views,book_views FROM events WHERE id=?", [eventId]);
  const paid = await one<{ c: number; qty: number; rev: number; cust: number; reg: number }>("SELECT COUNT(*) c, COALESCE(SUM(qty),0) qty, COALESCE(SUM(total),0) rev, COUNT(DISTINCT LOWER(email)) cust, COUNT(DISTINCT customer_id) reg FROM orders WHERE event_id=? AND status='paid'", [eventId]);
  const st = await q<{ status: string; c: number }>("SELECT status, COUNT(*) c FROM orders WHERE event_id=? GROUP BY status", [eventId]);
  const by = (s: string) => n(st.find((x) => x.status === s)?.c);
  const tiers = await q<{ name: string; qty: number; rev: number }>("SELECT oi.tier_name name, SUM(oi.qty) qty, SUM(oi.qty*oi.unit_price) rev FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE o.event_id=? AND o.status='paid' GROUP BY oi.tier_id, oi.tier_name ORDER BY rev DESC", [eventId]);
  const views = n(ev?.views), bv = n(ev?.book_views), orders = n(paid?.c);
  const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : "—");
  const cards: [string, string | number, string][] = [
    ["مشاهدات صفحة الفعالية", views.toLocaleString("en-US"), "👁️"], ["دخلوا صفحة الحجز", bv.toLocaleString("en-US"), "🪑"], ["نسبة التحويل (حجز ÷ مشاهدات)", pct(orders, views), "📈"],
    ["طلبات مدفوعة", orders, "✅"], ["معلّقة", by("pending"), "⏳"], ["ملغية / منتهية", by("cancelled") + by("expired") + by("refunded"), "✖️"],
    ["تذاكر / كراسي مباعة", n(paid?.qty), "🎟️"], ["إيراد (ج.م)", Math.round(n(paid?.rev)).toLocaleString("en-US"), "💰"], ["عملاء حجزوا", `${n(paid?.cust)} (${n(paid?.reg)} بحساب مسجّل)`, "👥"],
  ];
  return (
    <section className="mt-10 rounded-3xl border border-white/10 bg-white/[0.03] p-5 md:p-6">
      <h2 className="font-display text-xl font-black">📊 إحصائيات الفعالية</h2>
      <p className="mt-1 text-xs text-white/50">المشاهدات بتتحسب لكل زيارة لصفحة الفعالية أو الحجز (من غير الروبوتات). التحويل = الطلبات المدفوعة ÷ المشاهدات.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        {cards.map(([l, v, i]) => <div key={l} className="rounded-2xl bg-white/5 p-4"><p className="text-xs font-bold text-white/50">{i} {l}</p><p className="mt-1 text-2xl font-black">{v}</p></div>)}
      </div>
      {tiers.length > 0 && <div className="mt-5"><p className="mb-2 text-sm font-black">أداء الفئات</p>
        <div className="overflow-hidden rounded-2xl border border-white/10">{tiers.map((t) => <div key={t.name} className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5 text-sm last:border-0"><b>{t.name}</b><span className="text-white/60">{n(t.qty)} · {Math.round(n(t.rev)).toLocaleString("en-US")} ج.م</span></div>)}</div></div>}
    </section>
  );
}
