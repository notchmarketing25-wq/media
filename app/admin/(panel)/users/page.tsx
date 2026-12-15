import Link from "next/link";
import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Flash, PageHead, btn, td, th, when } from "@/components/admin";
import { Confirm } from "@/components/AdminForms";
import { deleteUser } from "../../actions";

export default async function Users({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await requireUser("admin");
  const rows = await q<{ id: number; name: string; email: string; role: string; active: number; last_login: string | null }>("SELECT id,name,email,role,active,last_login FROM users ORDER BY id");
  return (
    <>
      <PageHead title="المستخدمون"><Link href="/admin/users/new" className={btn}>+ مستخدم</Link></PageHead>
      <Flash sp={await searchParams} />
      <div className="overflow-x-auto rounded-2xl border border-white/10"><table className="w-full">
        <thead><tr><th className={th}>الاسم</th><th className={th}>الإيميل</th><th className={th}>الصلاحية</th><th className={th}>الحالة</th><th className={th}>آخر دخول</th><th className={th}></th></tr></thead>
        <tbody>{rows.map((u) => (
          <tr key={u.id} className="border-t border-white/10">
            <td className={td}><Link href={`/admin/users/${u.id}`} className="font-bold hover:text-lemon">{u.name}</Link></td>
            <td className={td} dir="ltr">{u.email}</td>
            <td className={td}>{u.role === "admin" ? "مدير" : "محرر"}</td>
            <td className={td}>{u.active ? "مفعّل" : "معطّل"}</td>
            <td className={td}>{when(u.last_login)}</td>
            <td className={td}>{u.id !== me.id && <Confirm action={deleteUser.bind(null, u.id)} label="حذف" message="حذف المستخدم؟" />}</td>
          </tr>))}</tbody>
      </table></div>
    </>
  );
}
