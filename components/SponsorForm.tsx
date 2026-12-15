"use client";
import { useActionState } from "react";
import { Captcha } from "./Captcha";
import { submitSponsorLead } from "@/app/public-actions";

type L = { company: string; contact: string; phone: string; email: string; send: string; thanks: string; err: string };
export function SponsorForm({ packages, f, preselect, billing, captcha }: { packages: { id: number; name: string }[]; f: L & { monthly?: string; yearly?: string }; preselect?: number; billing?: string; captcha?: string | null }) {
  const [st, action, pending] = useActionState(submitSponsorLead, null as null | { ok?: boolean; error?: boolean });
  if (st?.ok) return <p id="request" className="rounded-2xl bg-turq p-6 font-bold text-ink">{f.thanks}</p>;
  const c = "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 outline-none focus:border-lemon";
  return (
    <form id="request" action={action} className="max-w-xl space-y-3 rounded-2xl border border-white/10 p-6">
      <select name="package_id" defaultValue={preselect ?? packages[0]?.id} className={`${c} bg-ink`}>{packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      <select name="billing" defaultValue={billing === "yearly" ? "yearly" : "monthly"} className={`${c} bg-ink`}><option value="monthly">{f.monthly ?? "Monthly"}</option><option value="yearly">{f.yearly ?? "Yearly"}</option></select>
      <input name="company" placeholder={f.company} required className={c} />
      <input name="contact" placeholder={f.contact} required className={c} />
      <input name="phone" placeholder={f.phone} required className={c} inputMode="tel" />
      <input name="email" type="email" placeholder={f.email} className={c} />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {captcha && <Captcha siteKey={captcha} resetKey={st} />}
      {st?.error && <p className="text-sm text-pink">{f.err}</p>}
      <button disabled={pending} className="rounded-full bg-lemon px-6 py-3 font-black text-ink disabled:opacity-50">{f.send}</button>
    </form>
  );
}
