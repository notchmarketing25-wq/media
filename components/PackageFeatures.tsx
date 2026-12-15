import { q } from "@/lib/db";
import { saveFeature, deleteFeature } from "@/app/admin/actions";
import { Confirm, inputCls } from "./AdminForms";
import { ImageField } from "./MediaUI";

type Feat = { id: number; title_en: string; title_ar: string | null; duration_en: string | null; duration_ar: string | null; desc_en: string | null; desc_ar: string | null; image_url: string | null; sort_order: number };
const sm = `${inputCls} !py-1.5 text-sm`;
function F({ label, cls = "", children }: { label: string; cls?: string; children: React.ReactNode }) {
  return <label className={`block min-w-0 text-xs font-bold text-white/60 ${cls}`}><span className="mb-1 block">{label}</span>{children}</label>;
}
function Fields({ f }: { f?: Feat }) {
  const off = { autoComplete: "off", "data-lpignore": "true", "data-form-type": "other" } as const;
  return (
    <div className="grid gap-3 md:grid-cols-6">
      <F label="العنوان (English) *" cls="md:col-span-3"><input {...off} name="title_en" defaultValue={f?.title_en} required placeholder="e.g. Logo on the NFC card" className={sm} /></F>
      <F label="العنوان (عربي)" cls="md:col-span-3"><input {...off} name="title_ar" defaultValue={f?.title_ar ?? ""} dir="rtl" placeholder="مثال: اللوجو على ضهر كارت NFC" className={sm} /></F>
      <F label="المدة (English)" cls="md:col-span-2"><input {...off} name="duration_en" defaultValue={f?.duration_en ?? ""} placeholder="Full subscription period" className={sm} /></F>
      <F label="المدة (عربي)" cls="md:col-span-2"><input {...off} name="duration_ar" defaultValue={f?.duration_ar ?? ""} dir="rtl" placeholder="طول فترة الاشتراك" className={sm} /></F>
      <F label="الترتيب" cls="md:col-span-2"><input {...off} name="sort_order" type="number" defaultValue={f?.sort_order ?? 0} className={sm} /></F>
      <F label="الشرح (English)" cls="md:col-span-3"><textarea {...off} name="desc_en" defaultValue={f?.desc_en ?? ""} rows={3} className={sm} /></F>
      <F label="الشرح (عربي)" cls="md:col-span-3"><textarea {...off} name="desc_ar" defaultValue={f?.desc_ar ?? ""} rows={3} dir="rtl" className={sm} /></F>
      <div className="md:col-span-6"><span className="mb-1 block text-xs font-bold text-white/60">صورة توضيحية (مثال: شكل اللوجو على الكارت أو على بوست)</span><ImageField name="image_url" defaultValue={f?.image_url ?? ""} /></div>
    </div>
  );
}

export async function PackageFeatures({ packageId }: { packageId: number }) {
  const rows = await q<Feat>("SELECT * FROM package_features WHERE package_id=? ORDER BY sort_order,id", [packageId]);
  return (
    <section id="features" className="mt-12 scroll-mt-6 rounded-2xl border border-white/10 p-5">
      <h2 className="mb-1 text-xl font-black">🖼️ تفاصيل كل ميزة (بالصور)</h2>
      <p className="mb-5 text-sm text-white/50">كل ميزة بتظهر كارت في صفحة الباقة: رقم، عنوان، مدة، شرح وصورة توضيحية. لو مفيش مزايا هنا، الصفحة بتعرض المزايا النصية اللي فوق.</p>
      <div className="space-y-3">
        {rows.map((f, i) => (
          <details key={f.id} className="group rounded-xl border border-white/10 bg-white/[0.02] open:bg-white/[0.04]">
            <summary className="flex cursor-pointer list-none items-center gap-3 p-3 [&::-webkit-details-marker]:hidden">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-xs font-black">{String(i + 1).padStart(2, "0")}</span>
              {f.image_url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={f.image_url} alt="" className="h-10 w-14 rounded-md object-cover" /> : <span className="h-10 w-14 rounded-md bg-white/5" />}
              <span className="min-w-0 flex-1 truncate font-bold">{f.title_ar || f.title_en}</span>
              {f.duration_ar || f.duration_en ? <span className="hidden rounded-full bg-turq/15 px-3 py-0.5 text-xs font-bold text-turq sm:inline">{f.duration_ar || f.duration_en}</span> : null}
              <span className="text-xs font-bold text-white/40 group-open:hidden">تعديل ▾</span><span className="hidden text-xs font-bold text-white/40 group-open:inline">إغلاق ▴</span>
            </summary>
            <div className="border-t border-white/10 p-4">
              <form action={saveFeature.bind(null, packageId, f.id)} autoComplete="off">
                <Fields f={f} />
                <div className="mt-3 flex items-center gap-4"><button className="rounded-full bg-pink px-5 py-1.5 text-sm font-black">حفظ</button></div>
              </form>
              <div className="mt-2"><Confirm action={deleteFeature.bind(null, packageId, f.id)} label="حذف الميزة" message="حذف الميزة دي؟" /></div>
            </div>
          </details>
        ))}
        <details className="rounded-xl border border-dashed border-white/25 p-4 open:bg-white/[0.03]">
          <summary className="cursor-pointer list-none text-sm font-black text-lemon [&::-webkit-details-marker]:hidden">＋ ميزة جديدة</summary>
          <form action={saveFeature.bind(null, packageId, null)} autoComplete="off" className="mt-4">
            <Fields />
            <button className="mt-3 rounded-full bg-lemon px-5 py-1.5 text-sm font-black text-ink">إضافة</button>
          </form>
        </details>
      </div>
    </section>
  );
}
