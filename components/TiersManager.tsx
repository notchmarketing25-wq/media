import { getTiers, remaining } from "@/lib/tickets";
import { saveTier, deleteTier } from "@/app/admin/actions";
import { Confirm } from "./AdminForms";
import { TierForm } from "./TierForm";
import { t as tr } from "@/lib/i18n";
import { AiTiers } from "./AiTools";
import { aiOn, cfg } from "@/lib/cfg";
import { one } from "@/lib/db";

export async function TiersManager({ eventId }: { eventId: number }) {
  const tiers = await getTiers(eventId, false);
  const ev = await one<{ title_en: string; venue_en: string | null; starts_at: string }>("SELECT title_en,venue_en,starts_at FROM events WHERE id=?", [eventId]);
  const ai = aiOn(await cfg());
  const labels = tr("ar").book as unknown as Record<string, string>;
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
                  <TierForm action={saveTier.bind(null, eventId, t.id)} init={t} labels={labels} submit="حفظ التعديلات" submitCls="bg-pink" />
                  <div className="mt-3 flex items-center gap-5">{t.seated ? <a href={`/admin/seats/${t.id}`} className="text-sm font-bold text-turq">تعديل خريطة المقاعد (قفل ممرات)</a> : null}<Confirm action={deleteTier.bind(null, eventId, t.id)} label="حذف الفئة" message={`حذف فئة ${t.name_en}؟ لو عليها حجوزات هتتخفي بس.`} /></div>
                </div>
              </details>
            );
          })}
        </div>
      )}
      <details className="mt-4 rounded-xl border border-dashed border-white/25 p-4 open:bg-white/[0.03]" {...(tiers.length === 0 ? { open: true } : {})}>
        <summary className="cursor-pointer list-none text-sm font-black text-lemon [&::-webkit-details-marker]:hidden">＋ فئة جديدة</summary>
        <div className="mt-4"><TierForm action={saveTier.bind(null, eventId, null)} isNew labels={labels} submit="إضافة الفئة" submitCls="bg-lemon text-ink" /></div>
      </details>
    </section>
  );
}
