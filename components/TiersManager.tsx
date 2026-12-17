import { getTiers, remaining } from "@/lib/tickets";
import { saveTier, deleteTier } from "@/app/admin/actions";
import { Confirm, inputCls } from "./AdminForms";
import { AiTiers } from "./AiTools";
import { aiOn, cfg } from "@/lib/cfg";
import { one } from "@/lib/db";

const sm = `${inputCls} !py-1.5 text-sm`;
function F({ label, cls = "", children }: { label: string; cls?: string; children: React.ReactNode }) {
  return <label className={`block min-w-0 text-xs font-bold text-white/60 ${cls}`}><span className="mb-1 block">{label}</span>{children}</label>;
}
function Fields({ t }: { t?: Awaited<ReturnType<typeof getTiers>>[number] }) {
  const off = { autoComplete: "off", "data-lpignore": "true", "data-form-type": "other" } as const;
  return (
    <div className="grid gap-3 md:grid-cols-6">
      <F label="الاسم (English) *" cls="md:col-span-2"><input {...off} name="name_en" defaultValue={t?.name_en} placeholder="e.g. VIP" required className={sm} /></F>
      <F label="الاسم (عربي)" cls="md:col-span-2"><input {...off} name="name_ar" defaultValue={t?.name_ar ?? ""} placeholder="مثال: في آي بي" dir="rtl" className={sm} /></F>
      <F label="السعر (ج.م) *"><input {...off} name="price" type="number" step="any" min="0" defaultValue={t?.price ?? ""} placeholder="0" required className={sm} /></F>
      <F label="الكمية (0 = مفتوح)"><input {...off} name="quantity" type="number" min="0" defaultValue={t?.quantity ?? ""} placeholder="0" className={sm} /></F>
      <F label="الوصف (English)" cls="md:col-span-3"><input {...off} name="desc_en" defaultValue={t?.desc_en ?? ""} placeholder="What's included" className={sm} /></F>
      <F label="الوصف (عربي)" cls="md:col-span-3"><input {...off} name="desc_ar" defaultValue={t?.desc_ar ?? ""} placeholder="إيه اللي بتشمله" dir="rtl" className={sm} /></F>
      <F label="أقصى عدد في الطلب"><input {...off} name="max_per_order" type="number" min="1" defaultValue={t?.max_per_order ?? 10} className={sm} /></F>
      <F label="الترتيب"><input {...off} name="sort_order" type="number" defaultValue={0} className={sm} /></F>
      <label className="flex items-center gap-2 self-end pb-2 text-sm font-bold md:col-span-2"><input type="checkbox" name="seated" defaultChecked={!!t?.seated} className="h-5 w-5 accent-pink" />مقاعد محددة (خريطة مقاعد)</label>
      <F label="شكل التوزيع"><select {...off} name="seat_mode" defaultValue={t?.seat_mode ?? "rows"} className={sm}><option value="rows">صفوف كراسي</option><option value="tables">طاولات (كراسي حوالين طاولة)</option><option value="lounge">لاونج (كنب + كراسي)</option></select></F>
      <F label="التسعير (للطاولات/اللاونج)"><select {...off} name="table_pricing" defaultValue={t?.table_pricing ?? "person"} className={sm}><option value="person">سعر للفرد (كل كرسي لوحده)</option><option value="table">سعر للطاولة كاملة</option><option value="minimum">حد أدنى للطاولة (Minimum spend)</option></select></F>
      <F label="أقل عدد أفراد للطاولة (0 = بدون)"><input {...off} name="min_guests" type="number" min="0" max="50" defaultValue={(t as { min_guests?: number } | undefined)?.min_guests ?? 0} className={sm} /></F>
      <F label="اللي قدام المقاعد">
        <select {...off} name="stage_kind" defaultValue={t?.stage_kind ?? "stage"} className={sm}>
          <option value="stage">مسرح</option><option value="screen">شاشة</option><option value="pitch">ملعب</option><option value="runway">ممشى</option><option value="custom">نص مخصص</option><option value="none">بدون</option>
        </select></F>
      <F label="النص المخصص (لو اخترت نص مخصص)"><input {...off} name="stage_label" defaultValue={t?.stage_label ?? ""} maxLength={50} placeholder="مثال: المنصة الرئيسية" className={sm} /></F>
      <F label="عدد الصفوف / الطاولات"><input {...off} name="seat_rows" type="number" min="0" max="60" defaultValue={t?.seat_rows || ""} placeholder="مثال 10" className={sm} /></F>
      <F label="مقاعد كل صف / كراسي كل طاولة"><input {...off} name="seat_cols" type="number" min="0" max="80" defaultValue={t?.seat_cols || ""} placeholder="مثال 20" className={sm} /></F>
      <F label="اللون"><input name="color" type="color" defaultValue={t?.color ?? "#1D6CFF"} className="h-9 w-full rounded-lg bg-transparent" /></F>
      <label className="flex items-center gap-2 self-end pb-2 text-sm font-bold"><input type="checkbox" name="active" defaultChecked={t ? !!t.active : true} className="h-5 w-5 accent-pink" />ظاهرة</label>
    </div>
  );
}

export async function TiersManager({ eventId }: { eventId: number }) {
  const tiers = await getTiers(eventId, false);
  const ev = await one<{ title_en: string; venue_en: string | null; starts_at: string }>("SELECT title_en,venue_en,starts_at FROM events WHERE id=?", [eventId]);
  const ai = aiOn(await cfg());
  return (
    <section id="tiers" className="mt-12 rounded-2xl border border-white/10 p-5">
      <h2 className="mb-1 text-xl font-black">🎟️ فئات التذاكر</h2>
      <p className="mb-5 text-sm text-white/50">كل فئة ليها سعر وكمية. الكمية 0 تعني بدون حد. الحجوزات اللي اتعملت بتفضل محفوظة حتى لو اتخفت الفئة. لو فعّلت «مقاعد محددة» الكمية بتتحسب من (صفوف × مقاعد) والعميل بيختار مقعده من خريطة.</p>
      {ai && ev && <AiTiers title={ev.title_en} venue={ev.venue_en ?? ""} date={ev.starts_at} />}
      {tiers.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-white/10">
          <div className="hidden grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_5rem] gap-3 bg-white/5 px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white/50 md:grid">
            <span>الفئة</span><span>السعر</span><span>الكمية</span><span>مباع</span><span>متبقي</span><span>الحالة</span><span />
          </div>
          {tiers.map((t) => {
            const left = remaining(t);
            return (
              <details key={t.id} className="group border-t border-white/10 first:border-t-0 open:bg-white/[0.03]">
                <summary className="grid cursor-pointer list-none grid-cols-2 items-center gap-3 px-4 py-3 text-sm hover:bg-white/[0.03] md:grid-cols-[2fr_1fr_1fr_1fr_1fr_1fr_5rem] [&::-webkit-details-marker]:hidden">
                  <span className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1"><i className="h-8 w-1.5 shrink-0 rounded-full" style={{ background: t.color }} /><span className="min-w-0"><b className="block truncate">{t.name_en}</b><span className="block truncate text-xs text-white/40">{t.name_ar}{t.seated ? " · مقاعد محددة" : ""}</span></span></span>
                  <span className="font-black">{Number(t.price) === 0 ? "مجاني" : `${Number(t.price).toLocaleString("en-US")} ج.م`}</span>
                  <span className="text-white/70">{t.quantity > 0 ? t.quantity : "∞"}</span>
                  <span className="text-white/70">{t.taken}</span>
                  <span className={left === 0 ? "font-black text-pink" : "text-white/70"}>{left === null ? "∞" : left === 0 ? "نفدت" : left}</span>
                  <span><span className={`rounded-full px-2.5 py-0.5 text-xs font-black ${t.active ? "bg-turq text-ink" : "bg-white/15"}`}>{t.active ? "ظاهرة" : "مخفية"}</span></span>
                  <span className="text-xs font-bold text-white/40 group-open:hidden">تعديل ▾</span><span className="hidden text-xs font-bold text-white/40 group-open:inline">إغلاق ▴</span>
                </summary>
                <div className="border-t border-white/10 p-4">
                  <form action={saveTier.bind(null, eventId, t.id)} autoComplete="off">
                    <Fields t={t} />
                    <div className="mt-3 flex items-center gap-4"><button className="rounded-full bg-pink px-5 py-1.5 text-sm font-black">حفظ</button></div>
                  </form>
                  <div className="mt-3 flex items-center gap-5">{t.seated ? <a href={`/admin/seats/${t.id}`} className="text-sm font-bold text-turq">تعديل خريطة المقاعد (قفل ممرات)</a> : null}<Confirm action={deleteTier.bind(null, eventId, t.id)} label="حذف الفئة" message={`حذف فئة ${t.name_en}؟ لو عليها حجوزات هتتخفي بس.`} /></div>
                </div>
              </details>
            );
          })}
        </div>
      )}
      <details className="mt-4 rounded-xl border border-dashed border-white/25 p-4 open:bg-white/[0.03]" {...(tiers.length === 0 ? { open: true } : {})}>
        <summary className="cursor-pointer list-none text-sm font-black text-lemon [&::-webkit-details-marker]:hidden">＋ فئة جديدة</summary>
        <form action={saveTier.bind(null, eventId, null)} data-new-tier autoComplete="off" className="mt-4">
          <Fields />
          <button className="mt-3 rounded-full bg-lemon px-5 py-1.5 text-sm font-black text-ink">إضافة</button>
        </form>
      </details>
    </section>
  );
}
