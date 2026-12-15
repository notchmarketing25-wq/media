import { q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHead } from "@/components/admin";
import { inputCls } from "@/components/AdminForms";
import { getTiers, remaining } from "@/lib/tickets";
import { boxOfficeSale } from "../../actions";
import { money } from "@/lib/pay";

export default async function BoxOffice({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const sp = await searchParams;
  const events = await q<{ id: number; title_en: string; starts_at: string }>("SELECT id,title_en,starts_at FROM events WHERE status='published' ORDER BY starts_at DESC");
  const eventId = Number(sp.event) || 0;
  const tiers = eventId ? await getTiers(eventId) : [];
  return (
    <>
      <PageHead title="شباك البيع (Box Office)" />
      <p className="mb-6 text-sm text-white/50">بيع كاش من الشباك: بدون رسوم حجز، والتذاكر بتتصدر فوراً بـ QR ومدفوعة. ولو العميل معاه كارت NFC اكتب/امسح الـ UID وهيتخصم من محفظته.</p>
      {sp.err && <p className="mb-4 rounded-xl bg-pink/20 p-3 text-sm font-bold text-pink">{sp.err === "SOLD_OUT" ? "الكمية المطلوبة مش متاحة" : sp.err === "EMPTY" ? "اختار تذكرة واحدة على الأقل" : sp.err === "CARD" ? "كارت NFC غير مسجّل لأي عميل" : sp.err === "BALANCE" ? "رصيد محفظة العميل مش كفاية" : sp.err === "SEATED" ? "فئات المقاعد بتتباع من الموقع بس" : "بيانات غير صحيحة"}</p>}
      <form className="mb-8 flex gap-3">
        <select name="event" defaultValue={eventId || ""} className={`${inputCls} max-w-md`}>
          <option value="">اختار الفعالية…</option>{events.map((e) => <option key={e.id} value={e.id}>{e.title_en} — {e.starts_at.slice(0, 10)}</option>)}
        </select>
        <button className="rounded-xl border border-white/20 px-5 text-sm font-bold">فتح</button>
      </form>
      {eventId > 0 && (tiers.length === 0 ? <p className="text-white/50">الفعالية دي مفيهاش فئات تذاكر. ضيفها من صفحة تعديل الفعالية.</p> : (
        <form action={boxOfficeSale.bind(null, eventId)} className="max-w-xl space-y-4">
          {tiers.map((t) => {
            const left = remaining(t);
            return (
              <label key={t.id} className="flex items-center justify-between gap-4 rounded-xl border border-white/10 p-4" style={{ borderInlineStartColor: t.color, borderInlineStartWidth: 4 }}>
                <span><b>{t.name_en}</b> · {money(t.price, "ar")}<br /><span className="text-xs text-white/40">{left === null ? "بدون حد" : `متبقي ${left}`}</span></span>
                <input type="number" name={`q_${t.id}`} min="0" max={left ?? undefined} defaultValue="0" className={`${inputCls} !w-24`} />
              </label>
            );
          })}
          <input name="card_uid" placeholder="أو: المس كارت NFC للدفع من محفظة العميل (UID)" autoComplete="off" className={inputCls} dir="ltr" />
          <input name="name" placeholder="اسم المشتري (اختياري)" className={inputCls} />
          <input name="phone" placeholder="موبايل (اختياري)" className={inputCls} dir="ltr" />
          <button className="rounded-full bg-turq px-8 py-3 font-black text-ink">💵 إتمام البيع وإصدار التذاكر</button>
        </form>
      ))}
    </>
  );
}
