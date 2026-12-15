import { requireUser } from "@/lib/auth";
import { PageHead } from "@/components/admin";
import { PasswordForm } from "@/components/AdminForms";

export default async function Account() {
  const u = await requireUser();
  return (
    <>
      <PageHead title="حسابي" />
      <p className="mb-8 text-white/60">{u.name} · <span dir="ltr">{u.email}</span> · {u.role === "admin" ? "مدير" : "محرر"}</p>
      <h2 className="mb-4 font-black">تغيير كلمة السر</h2>
      <PasswordForm />
    </>
  );
}
