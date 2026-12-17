"use client";
import { useState } from "react";
import type { PayDetail } from "@/lib/pay";

// بيانات التحويل للطريقة المختارة: رابط، رقم/عنوان قابل للنسخ، اسم صاحب الحساب، QR، تعليمات
export function PayDetailsCard({ d, title, labels }: { d: PayDetail; title: string; labels: { open: string; copy: string; copied: string; holder: string; account: string } }) {
  const [ok, setOk] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(d.account); setOk(true); setTimeout(() => setOk(false), 1500); } catch { /* ignore */ } };
  return (
    <div className="rounded-2xl border border-lemon/40 bg-lemon/5 p-4">
      <p className="font-black text-lemon">{title}</p>
      <div className="mt-3 flex flex-wrap items-start gap-4">
        {d.qr && /* eslint-disable-next-line @next/next/no-img-element */ <img src={d.qr} alt="QR" className="h-32 w-32 rounded-xl bg-white p-1.5 object-contain" />}
        <div className="min-w-0 flex-1 space-y-2 text-sm">
          {d.account && <p className="flex flex-wrap items-center gap-2"><span className="text-white/50">{labels.account}:</span><b dir="ltr" className="break-all font-mono text-base">{d.account}</b><button type="button" onClick={copy} className="rounded-full border border-white/25 px-3 py-0.5 text-xs font-bold hover:border-lemon">{ok ? labels.copied : labels.copy}</button></p>}
          {d.holder && <p><span className="text-white/50">{labels.holder}:</span> <b>{d.holder}</b></p>}
          {d.note && <p className="whitespace-pre-line text-white/80">{d.note}</p>}
          {d.link && <a href={d.link} target="_blank" rel="noopener noreferrer" className="inline-block rounded-full bg-pink px-5 py-2 font-black">{labels.open} ↗</a>}
        </div>
      </div>
    </div>
  );
}
