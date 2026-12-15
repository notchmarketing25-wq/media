import { StatusPill } from "./MailStatus";
import { Icon } from "./Icon";
import { mailHint } from "@/lib/mail";

export type MailRow = { channel?: string; recipient?: string; subject: string; ok: number; error: string | null; created_at: string; status: string | null; customer_id?: number | null; kind?: string | null; status_at?: string | null };
const KIND: Record<string, string> = { verify: "تأكيد الإيميل", reset: "استعادة كلمة السر", tickets: "التذاكر", test: "تجربة" };
const t16 = (s: string) => s.slice(0, 16).replace("T", " ");
// صف مضغوط في سطر واحد؛ التفاصيل (الخطأ والحل) بتتفتح بسهم
export function MailLog({ rows, showRecipient = true }: { rows: MailRow[]; showRecipient?: boolean }) {
  return (
    <div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10">
      {rows.map((m, i) => {
        const hint = !m.ok && m.error ? mailHint(m.error) : "";
        const has = !!(m.error || m.status_at);
        const head = (
          <div className="flex min-w-0 items-center gap-2 px-4 py-2.5 text-sm">
            <StatusPill ok={!!m.ok} status={m.status} />
            {m.kind && <span className="hidden shrink-0 rounded bg-white/10 px-2 py-0.5 text-xs sm:inline">{KIND[m.kind] ?? m.kind}</span>}
            {showRecipient && m.recipient && <span dir="ltr" className="hidden max-w-[16rem] shrink-0 truncate font-bold md:inline">{m.recipient}</span>}
            <span className="min-w-0 flex-1 truncate text-white/70">{m.subject}</span>
            <span className="shrink-0 text-xs text-white/30" dir="ltr">{t16(m.created_at)}</span>
            {has && <Icon n="chevron" className="h-4 w-4 shrink-0 rotate-90 text-white/40 transition-transform group-open:-rotate-90" />}
          </div>
        );
        return has ? (
          <details key={i} className="group">
            <summary className="cursor-pointer list-none hover:bg-white/[0.03] [&::-webkit-details-marker]:hidden">{head}</summary>
            <div className="space-y-1.5 bg-black/20 px-4 pb-3 pt-1 text-xs">
              {showRecipient && m.recipient && <p className="text-white/50 md:hidden" dir="ltr">{m.recipient}</p>}
              {m.customer_id && <a href={`/admin/customers/${m.customer_id}#mail`} className="font-bold text-lemon">ملف العميل ←</a>}
              {m.status_at && m.status !== "sent" && <p className="text-white/40">آخر تحديث للحالة: {t16(m.status_at)}</p>}
              {m.error && <p className="break-words rounded-lg bg-pink/10 p-2 text-pink" dir="ltr">{m.error}</p>}
              {hint && <p className="font-bold text-lemon">{hint}</p>}
            </div>
          </details>
        ) : <div key={i} className="hover:bg-white/[0.03]">{head}</div>;
      })}
    </div>
  );
}
