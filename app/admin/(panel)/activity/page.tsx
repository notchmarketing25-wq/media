import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { resources } from "@/lib/resources";
import { PageHead, when } from "@/components/admin";
import { Icon } from "@/components/Icon";

const act: Record<string, [string, string]> = {
  create: ["أضاف", "plus"], update: ["عدّل", "edit"], delete: ["حذف", "x"], "status:published": ["نشر", "check"], "status:draft": ["أوقف نشر", "clock"],
  "status:active": ["شغّل", "check"], "status:paused": ["أوقف", "clock"], "status:contacted": ["تواصل مع", "phone"], "status:closed": ["أغلق", "check"], "status:paid": ["أكّد دفع", "check"], "status:cancelled": ["ألغى", "x"], "test-mail": ["جرّب إرسال إيميل من", "mail"], refund: ["رجّع فلوس", "wallet"],
};
const ent: Record<string, string> = { users: "مستخدم", settings: "الإعدادات", leads: "طلب معلن", tiers: "فئة تذاكر", customers: "عميل", orders: "حجز", sponsor_packages: "باقة رعاية" };

// سجل مبسّط: آخر 10 عمليات بس (ممكن توسّعها لـ 50)
export default async function Activity({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const more = (await searchParams).n === "50";
  const rows = await q<{ user_name: string; action: string; entity: string; label: string; created_at: string }>("SELECT user_name,action,entity,label,created_at FROM activity ORDER BY id DESC LIMIT " + (more ? 50 : 10));
  return (
    <>
      <PageHead title="آخر النشاط" />
      <ul className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10">
        {rows.length === 0 && <li className="p-5 text-white/40">لسه مفيش نشاط.</li>}
        {rows.map((r, i) => {
          const [verb, icon] = act[r.action] ?? [r.action, "info"];
          return (
            <li key={i} className="flex items-center gap-3 px-4 py-3 text-sm">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-turq"><Icon n={icon} className="h-4 w-4" /></span>
              <p className="min-w-0 flex-1 truncate"><b>{r.user_name}</b> <span className="text-white/60">{verb}</span> {resources[r.entity]?.singular ?? ent[r.entity] ?? r.entity}{r.label && r.label !== r.entity ? <span className="text-white/80"> «{r.label}»</span> : null}</p>
              <span className="shrink-0 text-xs text-white/30" dir="ltr">{when(r.created_at)}</span>
            </li>
          );
        })}
      </ul>
      <div className="mt-4 text-center">{more ? <Link href="/admin/activity" className="text-sm font-bold text-turq">عرض آخر 10 بس</Link> : <Link href="/admin/activity?n=50" className="text-sm font-bold text-turq">عرض آخر 50</Link>}</div>
    </>
  );
}
