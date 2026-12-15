import { Pager } from "@/components/Pager";
import { pageOf } from "@/lib/paging";
import Link from "next/link";
import { one, q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHead, td, th, when } from "@/components/admin";
import { money } from "@/lib/pay";

type C = { id: number; name: string; email: string; phone: string; balance: number; points: number; active: number; created_at: string; orders: number };
export default async function Customers({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams, pg = pageOf(sp);
  const term = (sp.q ?? "").trim();
  const total = (await one<{ c: number }>(`SELECT COUNT(*) c FROM customers c ${term ? "WHERE c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?" : ""}`, term ? Array(3).fill(`%${term}%`) : []))?.c ?? 0;
  const rows = await q<C>(`SELECT c.*, (SELECT COUNT(*) FROM orders o WHERE o.customer_id=c.id) orders FROM customers c ${term ? "WHERE c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?" : ""} ORDER BY c.id DESC LIMIT 25 OFFSET ${pg.offset}`, term ? Array(3).fill(`%${term}%`) : []);
  return (
    <>
      <PageHead title="العملاء" />
      <form className="mb-5"><input name="q" defaultValue={term} placeholder="اسم / إيميل / موبايل" className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm" /></form>
      <div className="overflow-x-auto rounded-2xl border border-white/10"><table className="w-full">
        <thead><tr><th className={th}>الاسم</th><th className={th}>الإيميل</th><th className={th}>الموبايل</th><th className={th}>المحفظة</th><th className={th}>النقاط</th><th className={th}>حجوزات</th><th className={th}>تسجيل</th></tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td className={`${td} text-white/40`} colSpan={7}>مفيش عملاء لسه</td></tr>}
          {rows.map((c) => (
            <tr key={c.id} className="border-t border-white/10 hover:bg-white/[0.03]">
              <td className={td}><Link href={`/admin/customers/${c.id}`} className="font-bold hover:text-lemon">{c.name}</Link>{!c.active && <span className="ms-2 text-xs text-pink">معطّل</span>}</td>
              <td className={td} dir="ltr">{c.email}</td><td className={td} dir="ltr">{c.phone}</td><td className={td}>{money(c.balance, "ar")}</td><td className={td}>{c.points}</td><td className={td}>{c.orders}</td><td className={td}>{when(c.created_at)}</td>
            </tr>))}
        </tbody>
      </table></div>
      <Pager total={total} page={pg.page} sp={sp} base="/admin/customers" />
    </>
  );
}
