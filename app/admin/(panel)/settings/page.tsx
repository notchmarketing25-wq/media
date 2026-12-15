import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/content";
import { Flash, PageHead } from "@/components/admin";
import { inputCls } from "@/components/AdminForms";
import { saveSettings } from "../../actions";

const fields: [string, string, string?][] = [
  ["loyalty_earn_pct", "نسبة نقاط الولاء (%)", "العميل بيكسب نقاط بنسبة من قيمة تذاكره (النقطة = 1 ج.م). الافتراضي 2. اكتب 0 لإيقافها"],
  ["hold_hours", "مدة حجز التذاكر المعلّقة (ساعات)", "الحجز اليدوي (InstaPay/تحويل…) بيحجز التذاكر المدة دي لحد ما تأكد الدفع. الافتراضي 24"],
  ["site_name", "اسم الموقع"], ["whatsapp", "رقم واتساب", "بالصيغة الدولية بدون + (مثال 201000000000)"], ["email", "إيميل التواصل"],
  ["instagram", "Instagram (رابط)"], ["facebook", "Facebook (رابط)"], ["tiktok", "TikTok (رابط)"], ["x", "X (رابط)"], ["youtube", "YouTube (رابط)"],
];
export default async function Settings({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser("admin");
  const s = await getSettings();
  return (
    <>
      <PageHead title="الإعدادات" />
      <Flash sp={await searchParams} />
      <form action={saveSettings} className="max-w-xl space-y-4">
        {fields.map(([k, label, help]) => (
          <label key={k} className="block"><span className="mb-1 block text-sm font-bold text-white/70">{label}</span>
            <input name={k} defaultValue={s[k] ?? ""} dir="ltr" className={inputCls} />{help && <span className="text-xs text-white/40">{help}</span>}</label>
        ))}
        <button className="rounded-full bg-pink px-8 py-3 font-black">حفظ</button>
      </form>
    </>
  );
}
