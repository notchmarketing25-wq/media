"use client";
import { useActionState } from "react";
import { loginCustomer, registerCustomer, transferMyTicket } from "@/app/customer-actions";

const c = "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 outline-none focus:border-lemon";
type L = Record<string, string>;
type St = null | { error?: string; ok?: string };

export function AuthForm({ mode, locale, next, t, errors }: { mode: "login" | "register"; locale: string; next: string; t: L; errors: L }) {
  const [st, action, pending] = useActionState(mode === "login" ? loginCustomer.bind(null, locale) : registerCustomer.bind(null, locale), null as St);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      {mode === "register" && <input name="name" placeholder={t.name} required className={c} autoComplete="name" />}
      <input name="email" type="email" placeholder={t.email} required className={c} dir="ltr" autoComplete="email" />
      {mode === "register" && <input name="phone" type="tel" placeholder={t.phone} required className={c} dir="ltr" autoComplete="tel" />}
      <input name="password" type="password" placeholder={t.password} required minLength={mode === "register" ? 8 : undefined} className={c} dir="ltr" autoComplete={mode === "login" ? "current-password" : "new-password"} />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {st?.error && <p className="text-sm font-bold text-pink">{errors[st.error] ?? errors.INVALID}</p>}
      <button disabled={pending} className="w-full rounded-full bg-pink py-3 font-black disabled:opacity-50">{mode === "login" ? t.login : t.register}</button>
    </form>
  );
}

export function TransferForm({ locale, ticketId, t, errors }: { locale: string; ticketId: number; t: L; errors: L }) {
  const [st, action, pending] = useActionState(transferMyTicket.bind(null, locale, ticketId), null as St);
  return (
    <details className="mt-2 text-sm">
      <summary className="cursor-pointer font-bold text-turq">{t.transfer}</summary>
      <form action={action} className="mt-2 space-y-2">
        <input name="to" placeholder={t.transferTo} required className={`${c} !py-2 text-sm`} dir="ltr" />
        {st?.error && <p className="text-xs font-bold text-pink">{errors[st.error] ?? errors.INVALID}</p>}
        <button disabled={pending} className="rounded-full bg-lemon px-4 py-1.5 text-xs font-black text-ink disabled:opacity-50">{t.send}</button>
      </form>
    </details>
  );
}
