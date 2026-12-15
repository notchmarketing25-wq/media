"use client";
import { useActionState, useState } from "react";
import { Captcha } from "./Captcha";
import { Icon } from "./Icon";
import { submitSponsorLead } from "@/app/public-actions";

type L = { company: string; contact: string; phone: string; email: string; send: string; thanks: string; err: string; monthly?: string; yearly?: string; reqTitle?: string; reqSub?: string; pkgLabel?: string; billLabel?: string; p1?: string; p2?: string; p3?: string };
const input = "w-full rounded-xl border border-white/15 bg-white/[0.06] py-3 pe-4 ps-11 outline-none transition placeholder:text-white/35 focus:border-turq focus:bg-white/10 focus:ring-2 focus:ring-turq/20";
function Field({ icon, children }: { icon: string; children: React.ReactNode }) {
  return <div className="relative"><Icon n={icon} className="pointer-events-none absolute start-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-white/40" />{children}</div>;
}
export function SponsorForm({ packages, f, preselect, billing, captcha }: { packages: { id: number; name: string }[]; f: L; preselect?: number; billing?: string; captcha?: string | null }) {
  const [st, action, pending] = useActionState(submitSponsorLead, null as null | { ok?: boolean; error?: boolean });
  const [bill, setBill] = useState(billing === "yearly" ? "yearly" : "monthly");
  const [pkg, setPkg] = useState(preselect ?? packages[0]?.id);
  if (st?.ok) return <div id="request" className="pop mx-auto max-w-xl rounded-3xl bg-gradient-to-br from-turq to-turq/70 p-8 text-center text-ink"><span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-ink text-turq"><Icon n="check" className="h-7 w-7" /></span><p className="mt-4 text-lg font-black">{f.thanks}</p></div>;
  return (
    <div id="request" className="grid scroll-mt-24 overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] lg:grid-cols-5">
      <div className="relative flex flex-col justify-between gap-8 bg-gradient-to-br from-pink via-[#b8175a] to-[#4a0c2a] p-8 lg:col-span-2 lg:p-10">
        <div className="absolute -bottom-10 -end-10 h-48 w-48 rounded-full bg-lemon/20 blur-2xl" />
        <div className="relative"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15"><Icon n="handshake" className="h-6 w-6" /></span>
          <h2 className="mt-5 font-display text-2xl font-black md:text-3xl">{f.reqTitle}</h2><p className="mt-2 text-white/80">{f.reqSub}</p></div>
        <ul className="relative space-y-3 text-sm font-bold">{[f.p1, f.p2, f.p3].filter(Boolean).map((p) => <li key={p} className="flex items-center gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lemon text-ink"><Icon n="check" className="h-3.5 w-3.5" /></span>{p}</li>)}</ul>
      </div>
      <form action={action} className="space-y-4 p-6 lg:col-span-3 lg:p-10">
        <input type="hidden" name="package_id" value={pkg} /><input type="hidden" name="billing" value={bill} />
        <div><p className="mb-2 text-xs font-black uppercase tracking-widest text-white/50">{f.pkgLabel}</p>
          <div className="flex flex-wrap gap-2">{packages.map((p) => <button type="button" key={p.id} onClick={() => setPkg(p.id)} aria-pressed={pkg === p.id} className={`rounded-full border px-5 py-2 text-sm font-black transition ${pkg === p.id ? "border-turq bg-turq text-ink" : "border-white/20 hover:border-white/50"}`}>{p.name}</button>)}</div></div>
        <div><p className="mb-2 text-xs font-black uppercase tracking-widest text-white/50">{f.billLabel}</p>
          <div className="inline-flex rounded-full border border-white/15 p-1">{(["monthly", "yearly"] as const).map((b) => <button type="button" key={b} onClick={() => setBill(b)} aria-pressed={bill === b} className={`rounded-full px-5 py-1.5 text-sm font-black transition ${bill === b ? "bg-lemon text-ink" : "text-white/60"}`}>{b === "monthly" ? f.monthly ?? "Monthly" : f.yearly ?? "Yearly"}</button>)}</div></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field icon="building"><input name="company" placeholder={f.company} required className={input} /></Field>
          <Field icon="user"><input name="contact" placeholder={f.contact} required className={input} /></Field>
          <Field icon="phone"><input name="phone" placeholder={f.phone} required className={input} inputMode="tel" /></Field>
          <Field icon="mail"><input name="email" type="email" placeholder={f.email} className={input} /></Field>
        </div>
        <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
        {captcha && <Captcha siteKey={captcha} resetKey={st} />}
        {st?.error && <p className="rounded-xl bg-pink/20 p-3 text-sm font-bold text-pink">{f.err}</p>}
        <button disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-lemon px-8 py-3.5 font-black text-ink shadow-lg shadow-lemon/10 transition hover:-translate-y-0.5 disabled:opacity-50"><Icon n="send" className="h-5 w-5" />{pending ? "…" : f.send}</button>
      </form>
    </div>
  );
}
