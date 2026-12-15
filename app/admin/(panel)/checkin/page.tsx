import { requireUser } from "@/lib/auth";
import { PageHead } from "@/components/admin";
import { CheckInForm } from "@/components/CheckInForm";

export default async function CheckInPage() {
  await requireUser();
  return (
    <>
      <PageHead title="تسجيل دخول الحضور" />
      <p className="mb-6 text-sm text-white/50">اكتب كود التذكرة أو استخدم قارئ باركود (بيكتب الكود وبيدوس Enter). التذكرة اللي بتتسجل مرة بتتحذّر لو اتمسحت تاني.</p>
      <CheckInForm />
    </>
  );
}
