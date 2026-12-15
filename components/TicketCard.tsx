import { Qr } from "./Qr";
import { Icon } from "./Icon";

export type TicketProps = {
  code: string; tier: string; holder: string; seat?: string | null; title: string; date: string; time: string; doors?: string | null; venue?: string | null;
  orderCode: string; index: number; total: number; locale: "ar" | "en";
};
const T = {
  ar: { admit: "تذكرة دخول", holder: "اسم الحاجز", seat: "المقعد", date: "التاريخ", time: "الموعد", doors: "فتح الأبواب", venue: "المكان", order: "رقم الحجز", scan: "اعرض الكود عند الدخول", of: "من" },
  en: { admit: "ADMIT ONE", holder: "Holder", seat: "Seat", date: "Date", time: "Time", doors: "Doors", venue: "Venue", order: "Order", scan: "Show this code at the entrance", of: "of" },
};
// تذكرة بشكل تيكيت حقيقي: جزء رئيسي + خط تقطيع + كعب فيه الـ QR
export function TicketCard(p: TicketProps) {
  const t = T[p.locale];
  const Cell = ({ k, v, icon }: { k: string; v: string; icon: string }) => (
    <div className="min-w-0"><p className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-white/40"><Icon n={icon} className="h-3 w-3" />{k}</p><p className="truncate text-sm font-bold">{v}</p></div>
  );
  return (
    <article className="relative flex flex-col overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-br from-[#1a1c1b] to-[#101211] shadow-xl sm:flex-row">
      <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-pink via-lemon to-turq" />
      {/* الجزء الرئيسي */}
      <div className="flex-1 p-5 pt-6 sm:p-6 sm:pt-7">
        <div className="flex items-center justify-between gap-3">
          <img src="/brand/notch.png" alt="NOTCH" className="h-6 w-auto" />
          <span className="rounded-full bg-pink px-3 py-0.5 text-[11px] font-black uppercase tracking-widest">{t.admit}</span>
        </div>
        <h3 className="mt-4 font-display text-xl font-black leading-tight md:text-2xl">{p.title}</h3>
        <p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-lemon px-3 py-0.5 text-sm font-black text-ink"><Icon n="ticket" className="h-3.5 w-3.5" />{p.tier}{p.seat ? ` · ${t.seat} ${p.seat}` : ""}</p>
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3">
          <Cell k={t.date} v={p.date} icon="calendar" /><Cell k={t.time} v={p.time} icon="clock" />
          {p.venue && <Cell k={t.venue} v={p.venue} icon="pin" />}
          {p.doors && <Cell k={t.doors} v={p.doors} icon="clock" />}
          <Cell k={t.holder} v={p.holder} icon="user" /><Cell k={t.order} v={p.orderCode} icon="file" />
        </div>
      </div>
      {/* خط التقطيع */}
      <div className="relative h-px sm:h-auto sm:w-px">
        <div className="absolute inset-x-6 top-0 border-t-2 border-dashed border-white/20 sm:inset-x-0 sm:inset-y-6 sm:border-s-2 sm:border-t-0" />
        <span className="absolute left-0 top-0 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink sm:left-1/2" />
        <span className="absolute right-0 top-0 h-6 w-6 -translate-y-1/2 translate-x-1/2 rounded-full bg-ink sm:hidden" />
        <span className="absolute bottom-0 left-1/2 hidden h-6 w-6 -translate-x-1/2 translate-y-1/2 rounded-full bg-ink sm:block" />
      </div>
      {/* الكعب */}
      <div className="flex flex-col items-center justify-center gap-2 p-5 sm:w-52 sm:p-6">
        <Qr code={p.code} size={148} />
        <p className="font-mono text-[11px] tracking-wider text-white/50" dir="ltr">{p.code}</p>
        <p className="text-center text-[11px] text-white/40">{t.scan}</p>
        <p className="text-xs font-black text-lemon">{p.index} {t.of} {p.total}</p>
      </div>
    </article>
  );
}
