import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { Icon } from "@/components/Icon";

export const dynamic = "force-dynamic";
export default async function Backup() {
  await requireUser("admin");
  const sizes = await q<{ n: string; mb: number }>("SELECT table_name n, ROUND((data_length+index_length)/1048576,2) mb FROM information_schema.tables WHERE table_schema=DATABASE() ORDER BY (data_length+index_length) DESC LIMIT 8");
  const total = sizes.reduce((a, x) => a + Number(x.mb), 0);
  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-black">النسخ الاحتياطي</h1>
      <p className="mt-2 text-white/60">نزّل نسخة كاملة من قاعدة البيانات (ملف SQL) واحفظها في مكان آمن. بتتفتح من phpMyAdmin → Import على الاستضافة.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <a href="/api/admin/backup" className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-lemon"><Icon n="download" className="h-7 w-7 text-lemon" /><p className="mt-3 font-black">نسخة كاملة (بالصور)</p><p className="mt-1 text-sm text-white/50">كل الجداول بما فيها الصور المرفوعة. ممكن تكون كبيرة.</p></a>
        <a href="/api/admin/backup?media=0" className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-lemon"><Icon n="download" className="h-7 w-7 text-turq" /><p className="mt-3 font-black">نسخة خفيفة (بدون الصور)</p><p className="mt-1 text-sm text-white/50">الحجوزات والعملاء والمحتوى والإعدادات فقط. أسرع وأصغر.</p></a>
      </div>
      <div className="mt-6 rounded-2xl border border-white/10 p-5 text-sm">
        <p className="font-black">حجم القاعدة الحالي: {total.toFixed(1)} MB</p>
        <ul className="mt-2 space-y-1 text-white/60">{sizes.map((s) => <li key={s.n} className="flex justify-between"><span dir="ltr">{s.n}</span><span>{Number(s.mb)} MB</span></li>)}</ul>
      </div>
      <div className="mt-6 rounded-2xl border border-pink/40 bg-pink/10 p-5 text-sm text-white/80">
        <p className="font-black text-pink">⚠️ مهم</p>
        <ul className="mt-2 list-disc space-y-1 ps-5"><li>الملف فيه بيانات العملاء ومفاتيح الربط (الإعدادات) — متشاركوش مع حد وخزّنه مشفّر.</li><li>انسخ نسخة قبل أي تحديث كبير، وبانتظام (أسبوعياً على الأقل) وقت الحجوزات.</li><li>كمان فعّل النسخ التلقائي لقاعدة البيانات من لوحة Hostinger (Backups) كطبقة تانية.</li></ul>
      </div>
    </div>
  );
}
