import { Pager } from "@/components/Pager";
import { pageOf } from "@/lib/paging";
import { one, q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Badge, PageHead, td, th, when } from "@/components/admin";
import { Confirm } from "@/components/AdminForms";
import { deleteLead, setLeadStatus } from "../../actions";

export default async function Leads({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams, pg = pageOf(sp);
  const total = (await one<{ c: number }>("SELECT COUNT(*) c FROM leads"))?.c ?? 0;
  const rows = await q<{ id: number; name: string; phone: string; message: string; status: string; created_at: string }>("SELECT * FROM leads ORDER BY status='new' DESC, id DESC LIMIT 25 OFFSET " + pg.offset);
  return (
    <>
      <PageHead title="طلبات المعلنين" />
      <div className="space-y-3">
        {rows.length === 0 && <p className="text-white/40">مفيش طلبات لسه</p>}
        {rows.map((l) => (
          <div key={l.id} className="rounded-2xl border border-white/10 p-5">
            <div className="flex flex-wrap items-center gap-3"><b>{l.name}</b><a href={`tel:${l.phone}`} dir="ltr" className="text-turq">{l.phone}</a>
              <a href={`https://wa.me/${l.phone.replace(/\D/g, "")}`} className="text-sm font-bold text-lemon">واتساب ↗</a><Badge v={l.status} /><span className="ms-auto text-xs text-white/40">{when(l.created_at)}</span></div>
            {l.message && <p className="mt-2 whitespace-pre-line text-sm text-white/70">{l.message}</p>}
            <div className="mt-3 flex gap-5">
              {l.status !== "contacted" && <Confirm action={setLeadStatus.bind(null, l.id, "contacted")} label="تم التواصل" message="تأكيد؟" className="text-sm font-bold text-lemon hover:underline" />}
              {l.status !== "closed" && <Confirm action={setLeadStatus.bind(null, l.id, "closed")} label="إغلاق" message="إغلاق الطلب؟" className="text-sm font-bold text-turq hover:underline" />}
              <Confirm action={deleteLead.bind(null, l.id)} label="حذف" message="حذف الطلب؟" />
            </div>
          </div>
        ))}
      </div>
      <Pager total={total} page={pg.page} sp={sp} base="/admin/leads" />
      <p className="hidden">{th}{td}</p>
    </>
  );
}
