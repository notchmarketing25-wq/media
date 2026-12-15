import { Pager } from "@/components/Pager";
import { pageOf } from "@/lib/paging";
import { one, q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { resources } from "@/lib/resources";
import { PageHead, td, th, when } from "@/components/admin";

const act: Record<string, string> = { create: "أضاف", update: "عدّل", delete: "حذف", "status:published": "نشر", "status:draft": "أوقف النشر", "status:active": "شغّل", "status:paused": "أوقف", "status:contacted": "تواصل", "status:closed": "أغلق" };
const ent: Record<string, string> = { users: "مستخدم", settings: "الإعدادات", leads: "طلب معلن" };

export default async function Activity({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams, pg = pageOf(sp);
  const total = (await one<{ c: number }>("SELECT COUNT(*) c FROM activity"))?.c ?? 0;
  const rows = await q<{ user_name: string; action: string; entity: string; label: string; created_at: string }>("SELECT user_name,action,entity,label,created_at FROM activity ORDER BY id DESC LIMIT 25 OFFSET " + pg.offset);
  return (
    <>
      <PageHead title="سجل النشاط" />
      <div className="overflow-x-auto rounded-2xl border border-white/10"><table className="w-full">
        <thead><tr><th className={th}>الوقت</th><th className={th}>المستخدم</th><th className={th}>العملية</th><th className={th}>العنصر</th></tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-white/10"><td className={td}>{when(r.created_at)}</td><td className={td}>{r.user_name}</td><td className={td}>{act[r.action] ?? r.action}</td><td className={td}>{resources[r.entity]?.singular ?? ent[r.entity] ?? r.entity} {r.label && `· ${r.label}`}</td></tr>)}</tbody>
      </table></div>
      <Pager total={total} page={pg.page} sp={sp} base="/admin/activity" />
    </>
  );
}
