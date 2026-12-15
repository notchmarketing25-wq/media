"use client";
import { useActionState } from "react";
import { doCheckIn } from "@/app/admin/actions";
import { inputCls } from "./AdminForms";

const ui = {
  ok: ["✅ تذكرة صالحة — تم تسجيل الدخول", "bg-turq text-ink"],
  used: ["⚠️ التذكرة اتستخدمت قبل كده", "bg-lemon text-ink"],
  void: ["❌ تذكرة ملغاة / مستردة", "bg-pink"],
  invalid: ["❌ تذكرة غير صحيحة أو مزوّرة", "bg-pink"],
} as const;

export function CheckInForm() {
  const [r, action, pending] = useActionState(doCheckIn, null);
  return (
    <div className="max-w-xl">
      <form action={action} className="flex gap-3">
        <input name="code" autoFocus autoComplete="off" placeholder="امسح كود التذكرة أو المس كارت NFC" className={inputCls} dir="ltr" />
        <button disabled={pending} className="rounded-full bg-pink px-6 font-black disabled:opacity-50">تأكيد</button>
      </form>
      {r && (
        <div className={`mt-6 rounded-2xl p-6 ${ui[r.state][1]}`}>
          <p className="text-xl font-black">{ui[r.state][0]}</p>
          {r.card && "unknown" in r.card && <p className="mt-2 text-sm font-bold">كارت NFC غير مسجّل لأي عميل</p>}
          {r.card && "name" in r.card && <p className="mt-2 text-sm font-bold">كارت: {r.card.name}{r.state === "ok" ? ` · متبقي له ${r.card.remaining} تذكرة` : r.card.remaining === 0 && r.state === "invalid" ? " · مفيش تذكرة صالحة النهاردة" : ""}</p>}
          {r.ticket && (
            <div className="mt-3 space-y-1 text-sm font-bold">
              <p>{r.ticket.event}</p><p>{r.ticket.tier_name}{r.ticket.seat ? ` · مقعد ${r.ticket.seat}` : ""} · {r.ticket.holder_name}</p>
              {r.state === "used" && r.ticket.checked_in_at && <p>دخل: {r.ticket.checked_in_at}</p>}
              <p dir="ltr" className="opacity-60">{r.ticket.code}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
