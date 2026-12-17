import { Pager } from "@/components/Pager";
import { pageOf } from "@/lib/paging";
import Link from "next/link";
import { one, q } from "@/lib/db";
import { sweepExpired } from "@/lib/account";
import { requireUser } from "@/lib/auth";
import { Badge, PageHead, td, th, when } from "@/components/admin";
import { orderStatusLabels } from "@/lib/resources";
import { money, payLabel } from "@/lib/pay";

type Row = { proof_url: string | null; id: number; code: string; title: string; name: string; phone: string; qty: number; total: number; payment_method: string; status: string; created_at: string };

export default async function Orders({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  await sweepExpired();
  const sp = await searchParams;
  const where: string[] = [], vals: unknown[] = [];
  if (sp.status) { where.push("o.status=?"); vals.push(sp.status); }
  if (sp.event) { where.push("o.event_id=?"); vals.push(Number(sp.event)); }
  const term = (sp.q ?? "").trim();
  if (term) { where.push("(o.code LIKE ? OR o.name LIKE ? OR o.phone LIKE ? OR o.email LIKE ?)"); vals.push(...Array(4).fill(`%${term}%`)); }
  const pg = pageOf(sp);
  const total = (await one<{ c: number }>(`SELECT COUNT(*) c FROM orders o JOIN events e ON e.id=o.event_id ${where.length ? "WHERE " + where.join(" AND ") : ""}`, vals))?.c ?? 0;
  const rows = await q<Row>(`SELECT o.*, e.title_en title FROM orders o JOIN events e ON e.id=o.event_id ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY o.id DESC LIMIT 25 OFFSET ${pg.offset}`, vals);
  const events = await q<{ id: number; title_en: string }>("SELECT id,title_en FROM events ORDER BY starts_at DESC");
  return (
    <>
      <PageHead title="الحجوزات" />
      <form className="mb-5 flex flex-wrap gap-3">
        <input name="q" defaultValue={term} placeholder="كود / اسم / موبايل / إيميل" className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm" />
        <select name="status" defaultValue={sp.status ?? ""} className="rounded-xl border border-white/15 bg-ink px-4 py-2 text-sm">
          <option value="">كل الحالات</option>{Object.entries(orderStatusLabels).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select name="event" defaultValue={sp.event ?? ""} className="rounded-xl border border-white/15 bg-ink px-4 py-2 text-sm">
          <option value="">كل الفعاليات</option>{events.map((e) => <option key={e.id} value={e.id}>{e.title_en}</option>)}
        </select>
        <button className="rounded-xl border border-white/20 px-4 text-sm font-bold">تصفية</button>
      </form>
      <div className="overflow-x-auto rounded-2xl border border-white/10"><table className="w-full">
        <thead><tr><th className={th}>الكود</th><th className={th}>الفعالية</th><th className={th}>العميل</th><th className={th}>التذاكر</th><th className={th}>الإجمالي</th><th className={th}>الدفع</th><th className={th}>الحالة</th><th className={th}>الوقت</th></tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td className={`${td} text-white/40`} colSpan={8}>مفيش حجوزات</td></tr>}
          {rows.map((o) => (
            <tr key={o.id} className="border-t border-white/10 hover:bg-white/[0.03]">
              <td className={td}><Link href={`/admin/orders/${o.id}`} className="font-bold text-lemon" dir="ltr">{o.code}</Link></td>
              <td className={td}>{o.title}</td><td className={td}>{o.name}<br /><span className="text-xs text-white/40" dir="ltr">{o.phone}</span></td>
              <td className={td}>{o.qty}</td><td className={td}>{money(o.total, "ar")}</td><td className={td}>{payLabel(o.payment_method, "ar")}{o.proof_url ? " 🧾" : ""}</td>
              <td className={td}><Badge v={o.status} /></td><td className={td}>{when(o.created_at)}</td>
            </tr>))}
        </tbody>
      </table></div>
      <Pager total={total} page={pg.page} sp={sp} base="/admin/orders" />
    </>
  );
}
