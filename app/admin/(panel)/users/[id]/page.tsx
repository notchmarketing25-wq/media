import Link from "next/link";
import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHead } from "@/components/admin";
import { UserForm } from "@/components/AdminForms";

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("admin");
  const { id } = await params;
  const isNew = id === "new";
  const v = isNew ? { name: "", email: "", role: "editor", active: 1 } : await one<{ name: string; email: string; role: string; active: number }>("SELECT name,email,role,active FROM users WHERE id=?", [Number(id)]);
  if (!v) notFound();
  return (
    <>
      <PageHead title={isNew ? "مستخدم جديد" : "تعديل مستخدم"}><Link href="/admin/users" className="text-sm font-bold text-white/60">← رجوع</Link></PageHead>
      <UserForm id={isNew ? null : Number(id)} v={v} />
    </>
  );
}
