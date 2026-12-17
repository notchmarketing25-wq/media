"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

// رفع صورة التحويل (الإيصال) للطلب المعلّق
export function ProofUpload({ code, current, t }: { code: string; current: string | null; t: Record<string, string> }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [prev, setPrev] = useState<string | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const send = async (f: File) => {
    setErr(""); setPrev(URL.createObjectURL(f)); setBusy(true);
    const fd = new FormData(); fd.append("file", f);
    const r = await fetch(`/api/order/${code}/proof`, { method: "POST", body: fd }).catch(() => null);
    setBusy(false);
    if (!r || !r.ok) { const j = await r?.json().catch(() => null); setErr(j?.error || t.proofFail); return; }
    router.refresh();
  };
  const shown = prev || (current ? `/api/order/${code}/proof?v=${encodeURIComponent(current)}` : null);
  return (
    <div className="mt-5 rounded-2xl border border-white/15 bg-white/[0.04] p-4">
      <p className="font-black">{t.proofTitle}</p>
      <p className="mt-1 text-xs text-white/60">{t.proofHint}</p>
      {shown && /* eslint-disable-next-line @next/next/no-img-element */ <a href={shown} target="_blank" rel="noopener noreferrer"><img src={shown} alt="" className="mt-3 max-h-60 rounded-xl border border-white/10" /></a>}
      {current && !busy && <p className="mt-2 text-sm font-bold text-turq">✓ {t.proofDone}</p>}
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void send(f); }} />
      <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="mt-3 rounded-full bg-pink px-6 py-2.5 font-black disabled:opacity-50">{busy ? t.working : current ? t.proofReplace : t.proofPick}</button>
      {err && <p className="mt-2 text-sm font-bold text-pink">{err}</p>}
    </div>
  );
}
