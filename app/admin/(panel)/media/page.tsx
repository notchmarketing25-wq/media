import { requireUser } from "@/lib/auth";
import { PageHead } from "@/components/admin";
import { MediaManager } from "@/components/MediaUI";

export default async function MediaPage() {
  await requireUser();
  return (
    <>
      <PageHead title="مكتبة الصور" />
      <p className="mb-6 text-sm text-white/50">ارفع الصور هنا مرة واحدة، وبعدين اختارها من أي فعالية أو خبر أو إعلان. الصور بتتصغّر تلقائياً قبل الرفع.</p>
      <MediaManager />
    </>
  );
}
