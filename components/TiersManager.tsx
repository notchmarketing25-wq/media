import { getTiers, remaining } from "@/lib/tickets";
import { saveTier, deleteTier } from "@/app/admin/actions";
import { Confirm, inputCls } from "./AdminForms";

const sm = `${inputCls} !py-1.5 text-sm`;
function Fields({ t }: { t?: Awaited<ReturnType<typeof getTiers>>[number] }) {
  return (
    <div className="grid gap-2 md:grid-cols-6">
      <input name="name_en" defaultValue={t?.name_en} placeholder="Name (EN) *" required className={`${sm} md:col-span-2`} />
      <input name="name_ar" defaultValue={t?.name_ar ?? ""} placeholder="الاسم (عربي)" dir="rtl" className={`${sm} md:col-span-2`} />
      <input name="price" type="number" step="any" min="0" defaultValue={t?.price ?? ""} placeholder="السعر ج.م" required className={sm} />
      <input name="quantity" type="number" min="0" defaultValue={t?.quantity ?? ""} placeholder="الكمية (0=مفتوح)" className={sm} title="0 = بدون حد" />
      <input name="desc_en" defaultValue={t?.desc_en ?? ""} placeholder="Description (EN)" className={`${sm} md:col-span-3`} />
      <input name="desc_ar" defaultValue={t?.desc_ar ?? ""} placeholder="وصف (عربي)" dir="rtl" className={`${sm} md:col-span-3`} />
      <input name="max_per_order" type="number" min="1" defaultValue={t?.max_per_order ?? 10} className={sm} title="أقصى عدد في الطلب الواحد" />
      <input name="sort_order" type="number" defaultValue={0} className={sm} title="الترتيب" />
      <input name="color" type="color" defaultValue={t?.color ?? "#EE1F6F"} className="h-9 w-full rounded-lg bg-transparent" title="اللون" />
      <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="active" defaultChecked={t ? !!t.active : true} className="h-5 w-5 accent-pink" />ظاهرة</label>
    </div>
  );
}

export async function TiersManager({ eventId }: { eventId: number }) {
  const tiers = await getTiers(eventId, false);
  return (
    <section id="tiers" className="mt-12 rounded-2xl border border-white/10 p-5">
      <h2 className="mb-1 text-xl font-black">🎟️ فئات التذاكر</h2>
      <p className="mb-5 text-sm text-white/50">كل فئة ليها سعر وكمية. الكمية 0 تعني بدون حد. الحجوزات اللي اتعملت بتفضل محفوظة حتى لو اتخفت الفئة.</p>
      <div className="space-y-4">
        {tiers.map((t) => {
          const left = remaining(t);
          return (
            <div key={t.id} className="rounded-xl border border-white/10 p-4" style={{ borderInlineStartColor: t.color, borderInlineStartWidth: 4 }}>
              <form action={saveTier.bind(null, eventId, t.id)}>
                <Fields t={t} />
                <div className="mt-3 flex items-center gap-4">
                  <button className="rounded-full bg-pink px-5 py-1.5 text-sm font-black">حفظ</button>
                  <span className="text-xs text-white/50">محجوز/مباع: {t.taken}{left !== null && ` · متبقي: ${left}`}</span>
                </div>
              </form>
              <div className="mt-2"><Confirm action={deleteTier.bind(null, eventId, t.id)} label="حذف الفئة" message="حذف الفئة؟ لو عليها حجوزات هتتخفي بس." /></div>
            </div>
          );
        })}
        <form action={saveTier.bind(null, eventId, null)} className="rounded-xl border border-dashed border-white/25 p-4">
          <p className="mb-3 text-sm font-black text-lemon">＋ فئة جديدة</p>
          <Fields />
          <button className="mt-3 rounded-full bg-lemon px-5 py-1.5 text-sm font-black text-ink">إضافة</button>
        </form>
      </div>
    </section>
  );
}
