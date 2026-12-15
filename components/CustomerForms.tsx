"use client";
import { useActionState } from "react";
import Link from "next/link";
import { startTopup, updateProfile, forgotPassword, loginCustomer, registerCustomer, resendVerification, resetPassword, transferMyTicket } from "@/app/customer-actions";
import { Captcha } from "./Captcha";
import { Icon } from "./Icon";

const c = "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 outline-none focus:border-lemon";
type L = Record<string, string>;
type St = null | { error?: string; ok?: string };

export function GoogleButton({ locale, next, label }: { locale: string; next: string; label: string }) {
  return (
    <a href={`/api/auth/google?l=${locale}&next=${encodeURIComponent(next)}`} className="flex w-full items-center justify-center gap-3 rounded-full border border-white/25 bg-white py-3 font-bold text-ink">
      <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.150-3.090-.380-4.550H24v9.020h12.940c-.580 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.480-1.450-.760-2.990-.760-4.590s.270-3.140.760-4.590l-7.980-6.190C.920 16.460 0 20.120 0 24c0 3.880.920 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>
      {label}
    </a>
  );
}

export function AuthForm({ mode, locale, next, t, errors, captcha, canReset }: { mode: "login" | "register"; locale: string; next: string; t: L; errors: L; captcha?: string | null; canReset?: boolean }) {
  const [st, action, pending] = useActionState(mode === "login" ? loginCustomer.bind(null, locale) : registerCustomer.bind(null, locale), null as St);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="next" value={next} />
      {mode === "register" && <input name="name" placeholder={t.name} required className={c} autoComplete="name" />}
      <input name="email" type="email" placeholder={t.email} required className={c} dir="ltr" autoComplete="email" />
      {mode === "register" && <input name="phone" type="tel" placeholder={t.phone} required className={c} dir="ltr" autoComplete="tel" />}
      <input name="password" type="password" placeholder={t.password} required minLength={mode === "register" ? 8 : undefined} className={c} dir="ltr" autoComplete={mode === "login" ? "current-password" : "new-password"} />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {captcha && <Captcha siteKey={captcha} resetKey={st} />}
      {st?.error && <p className="text-sm font-bold text-pink">{errors[st.error] ?? errors.INVALID}</p>}
      {st?.ok === "VERIFY" && <p className="rounded-xl bg-turq p-3 text-sm font-bold text-ink">{t.checkMail}</p>}
      {mode === "login" && canReset && <p className="text-end text-sm"><Link href={`/${locale}/forgot`} className="font-bold text-turq">{t.forgot}</Link></p>}
      <button disabled={pending} className="w-full rounded-full bg-pink py-3 font-black disabled:opacity-50">{mode === "login" ? t.login : t.register}</button>
      {st?.error === "UNVERIFIED" && <ResendForm locale={locale} t={t} />}
    </form>
  );
}

function ResendForm({ locale, t }: { locale: string; t: L }) {
  const [st, action] = useActionState(resendVerification.bind(null, locale), null as St);
  return st?.ok ? <p className="text-sm font-bold text-turq">{t.checkMail}</p> : (
    <button formAction={action} className="w-full text-sm font-bold text-turq underline">{t.resend}</button>
  );
}

export function ForgotForm({ locale, t, errors, captcha }: { locale: string; t: L; errors: L; captcha?: string | null }) {
  const [st, action, pending] = useActionState(forgotPassword.bind(null, locale), null as St);
  if (st?.ok) return <p className="rounded-xl bg-turq p-4 font-bold text-ink">{t.resetSent}</p>;
  return (
    <form action={action} className="space-y-3">
      <input name="email" type="email" placeholder={t.email} required className={c} dir="ltr" autoComplete="email" />
      {captcha && <Captcha siteKey={captcha} resetKey={st} />}
      {st?.error && <p className="text-sm font-bold text-pink">{errors[st.error] ?? errors.INVALID}</p>}
      <button disabled={pending} className="w-full rounded-full bg-pink py-3 font-black disabled:opacity-50">{t.sendReset}</button>
    </form>
  );
}
export function ResetForm({ locale, token, t, errors }: { locale: string; token: string; t: L; errors: L }) {
  const [st, action, pending] = useActionState(resetPassword.bind(null, locale), null as St);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="token" value={token} />
      <input name="password" type="password" placeholder={t.newPassword} required minLength={8} className={c} dir="ltr" autoComplete="new-password" />
      {st?.error && <p className="text-sm font-bold text-pink">{errors[st.error] ?? errors.INVALID}</p>}
      <button disabled={pending} className="w-full rounded-full bg-pink py-3 font-black disabled:opacity-50">{t.savePassword}</button>
    </form>
  );
}
export const GoogleIcon = Icon;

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

export function ProfileForm({ locale, me, t, errors }: { locale: string; me: { name: string; phone: string; email: string }; t: L; errors: L }) {
  const [st, action, pending] = useActionState(updateProfile.bind(null, locale), null as St);
  return (
    <form action={action} className="space-y-3">
      <label className="block text-sm font-bold text-white/70">{t.fullName}<span className="relative mt-1 block"><Icon n="user" className="pointer-events-none absolute end-3 top-3.5 h-5 w-5 text-white/40" /><input name="name" defaultValue={me.name} required className={`${c} pe-11`} autoComplete="name" /></span></label>
      <label className="block text-sm font-bold text-white/70">{t.phone}<span className="relative mt-1 block"><Icon n="phone" className="pointer-events-none absolute end-3 top-3.5 h-5 w-5 text-white/40" /><input name="phone" defaultValue={me.phone} placeholder="01xxxxxxxxx" className={`${c} pe-11`} dir="ltr" autoComplete="tel" /></span></label>
      <label className="block text-sm font-bold text-white/70">{t.email}<span className="relative mt-1 block"><Icon n="mail" className="pointer-events-none absolute end-3 top-3.5 h-5 w-5 text-white/40" /><input value={me.email} readOnly className={`${c} pe-11 opacity-60`} dir="ltr" /></span><span className="text-xs font-normal text-white/40">{t.emailLocked}</span></label>
      {st?.error && <p className="text-sm font-bold text-pink">{errors[st.error] ?? errors.INVALID}</p>}
      {st?.ok && <p className="text-sm font-bold text-turq">{t.profileSaved}</p>}
      <button disabled={pending} className="rounded-full bg-pink px-8 py-3 font-black disabled:opacity-50">{t.saveChanges}</button>
    </form>
  );
}

export function TopupForm({ locale, t, errors }: { locale: string; t: L; errors: L }) {
  const [st, action, pending] = useActionState(startTopup.bind(null, locale), null as St);
  return (
    <form action={action} className="mt-3 flex flex-wrap items-center gap-2">
      <input name="amount" type="number" min="50" max="20000" step="1" placeholder={t.topupAmount} required className={`${c} !w-40 !py-2`} dir="ltr" />
      {[100, 200, 500].map((v) => <button key={v} type="button" onClick={(e) => { const f = (e.currentTarget.form as HTMLFormElement).elements.namedItem("amount") as HTMLInputElement; f.value = String(v); }} className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-bold hover:border-lemon">{v}</button>)}
      <button disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-turq px-5 py-2 text-sm font-black text-ink disabled:opacity-50"><Icon n="wallet" className="h-4 w-4" />{pending ? "…" : t.topupBtn}</button>
      {st?.error && <p className="w-full text-sm font-bold text-pink">{errors[st.error] ?? errors.INVALID}</p>}
    </form>
  );
}
