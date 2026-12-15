import { Pager } from "@/components/Pager";
import { pageOf } from "@/lib/paging";
import Link from "next/link";
import { notFound } from "next/navigation";
import { one, q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { resources, placementLabels, bookingLabels } from "@/lib/resources";
import { Badge, Flash, PageHead, btn, td, th, when } from "@/components/admin";
import { Confirm } from "@/components/AdminForms";
import { deleteRecord, setStatus } from "../../actions";

type Row = Record<string, string | number | null>;

export default async function ListPage({ params, searchParams }: { params: Promise<{ resource: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const { resource } = await params;
  const r = resources[resource];
  if (!r) notFound();
  const sp = await searchParams;
  const status = sp.status && r.statusField ? sp.status : null;
  const search = (sp.q ?? "").trim();
  const where: string[] = [], vals: unknown[] = [];
  if (status) { where.push(`${r.statusField}=?`); vals.push(status); }
  if (search) { where.push(`${r.titleField} LIKE ?`); vals.push(`%${search}%`); }
  const pg = pageOf(sp);
  const total = (await one<{ c: number }>(`SELECT COUNT(*) c FROM ${r.table} ${where.length ? "WHERE " + where.join(" AND ") : ""}`, vals))?.c ?? 0;
  const rows = await q<Row>(`SELECT * FROM ${r.table} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY ${r.orderBy} LIMIT 25 OFFSET ${pg.offset}`, vals);
  const statusOpts = r.fields.find((f) => f.name === r.statusField)?.options ?? [];
  return (
    <>
      <PageHead title={r.label}><Link href={`/admin/${r.key}/new`} className={btn}>+ {r.singular} جديد</Link></PageHead>
      <Flash sp={sp} />
      {sp.err === "has_orders" && <p className="mb-6 rounded-xl bg-pink/20 p-3 text-sm font-bold text-pink">مينفعش تحذف فعالية عليها حجوزات. أرشفها بدل الحذف.</p>}
      <form className="mb-5 flex flex-wrap gap-3">
        <input name="q" defaultValue={search} placeholder="بحث بالعنوان…" className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm" />
        {statusOpts.length > 0 && (
          <select name="status" defaultValue={status ?? ""} className="rounded-xl border border-white/15 bg-ink px-4 py-2 text-sm">
            <option value="">كل الحالات</option>{statusOpts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )}
        <button className="rounded-xl border border-white/20 px-4 text-sm font-bold">تصفية</button>
      </form>
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="w-full">
          <thead><tr>{r.list.map((c) => <th key={c.name} className={th}>{c.label}</th>)}<th className={th}></th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td className={`${td} text-white/40`} colSpan={r.list.length + 1}>مفيش بيانات</td></tr>}
            {rows.map((row) => (
              <tr key={row.id as number} className="border-t border-white/10 hover:bg-white/[0.03]">
                {r.list.map((c, i) => {
                  const v = row[c.name];
                  let cell: React.ReactNode = v ?? "—";
                  if (c.kind === "status") cell = <Badge v={String(v)} />;
                  else if (c.kind === "date") cell = when(v as string | null);
                  else if (c.kind === "bool") cell = v ? "⭐" : "";
                  else if (c.kind === "color") cell = <span className={`inline-block h-5 w-5 rounded-full ${v === "pink" ? "bg-pink" : v === "lemon" ? "bg-lemon" : "bg-turq"}`} />;
                  else if (c.name === "placement") cell = placementLabels[String(v)] ?? v;
                  else if (c.name === "booking_mode") cell = bookingLabels[String(v)] ?? v;
                  if (i === 0) cell = <Link href={`/admin/${r.key}/${row.id}`} className="font-bold hover:text-lemon">{cell}</Link>;
                  return <td key={c.name} className={td}>{cell}</td>;
                })}
                <td className={`${td} whitespace-nowrap`}>
                  <div className="flex items-center justify-end gap-4">
                    {["events", "news", "ads"].includes(r.key) && r.statusField && (row[r.statusField] === "published" || row[r.statusField] === "active") && (
                      <Confirm action={setStatus.bind(null, r.key, row.id as number, r.key === "ads" ? "paused" : "draft")} label={r.key === "ads" ? "إيقاف" : "إلغاء النشر"} message="متأكد؟" className="text-sm font-bold text-lemon hover:underline" />
                    )}
                    {["events", "news", "ads"].includes(r.key) && r.statusField && (row[r.statusField] === "draft" || row[r.statusField] === "paused") && (
                      <Confirm action={setStatus.bind(null, r.key, row.id as number, r.key === "ads" ? "active" : "published")} label={r.key === "ads" ? "تشغيل" : "نشر"} message="متأكد؟" className="text-sm font-bold text-turq hover:underline" />
                    )}
                    <Link href={`/admin/${r.key}/${row.id}`} className="text-sm font-bold hover:underline">تعديل</Link>
                    <Confirm action={deleteRecord.bind(null, r.key, row.id as number)} label="حذف" message={`حذف ${r.singular}؟ لا يمكن التراجع.`} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager total={total} page={pg.page} sp={sp} base={`/admin/${r.key}`} />
    </>
  );
}
