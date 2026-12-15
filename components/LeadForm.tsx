"use client";
import { useActionState } from "react";
import { Captcha } from "./Captcha";
import { submitLead } from "@/app/admin/actions";

type Labels = { title: string; name: string; phone: string; message: string; send: string; thanks: string; err: string };
export function LeadForm({ f, captcha }: { f: Labels; captcha?: string | null }) {
  const [st, action, pending] = useActionState(submitLead, null as null | { ok?: boolean; error?: boolean });
  if (st?.ok) return <p className="mt-10 rounded-2xl bg-turq p-6 font-bold text-ink">{f.thanks}</p>;
  const input = "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 outline-none focus:border-lemon";
  return (
    <form action={action} className="mt-10 max-w-xl space-y-3 rounded-2xl border border-white/10 p-6">
      <h2 className="font-display text-xl font-black">{f.title}</h2>
      <input name="name" placeholder={f.name} className={input} required />
      <input name="phone" placeholder={f.phone} className={input} required inputMode="tel" />
      <textarea name="message" placeholder={f.message} rows={3} className={input} />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {captcha && <Captcha siteKey={captcha} resetKey={st} />}
      {st?.error && <p className="text-sm text-pink">{f.err}</p>}
      <button disabled={pending} className="rounded-full bg-lemon px-6 py-3 font-black text-ink disabled:opacity-50">{f.send}</button>
    </form>
  );
}
