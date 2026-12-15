"use client";
import { useState } from "react";
import { Icon } from "./Icon";

async function call(body: unknown): Promise<{ text?: string; tiers?: Tier[]; error?: string }> {
  const r = await fetch("/api/admin/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.json().catch(() => ({ error: "تعذّر الاتصال" }));
}
const formOf = (el: HTMLElement) => el.closest("form") as HTMLFormElement;
const val = (f: HTMLFormElement, n: string) => (f.elements.namedItem(n) as HTMLInputElement | null)?.value ?? "";
const setVal = (f: HTMLFormElement, n: string, v: string) => { const e = f.elements.namedItem(n) as HTMLInputElement | null; if (e) { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); } };
const ctxOf = (f: HTMLFormElement) => { const o: Record<string, string> = {}; for (const [k, v] of new FormData(f).entries()) if (typeof v === "string" && v.trim() && !/^(\$|image|gallery|slug|password)/.test(k) && k.length < 40) o[k] = v; return o; };

const btn = "inline-flex items-center gap-1 rounded-full border border-turq/40 px-3 py-1 text-xs font-bold text-turq hover:bg-turq/10 disabled:opacity-50";

export function AiBar({ name, other, kind }: { name: string; other?: string; kind?: string }) {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const lang = name.endsWith("_ar") ? "ar" : "en";
  const run = async (what: "translate" | "write", el: HTMLElement) => {
    const f = formOf(el); setErr(""); setBusy(what);
    const res = what === "translate" ? await call({ task: "translate", text: val(f, other!), to: lang }) : await call({ task: "write", kind, lang, context: ctxOf(f) });
    setBusy(null);
    if (res.error) setErr(res.error); else if (res.text) setVal(f, name, res.text);
  };
  return (
    <span className="mt-1 flex flex-wrap items-center gap-2">
      {other && <button type="button" disabled={!!busy} onClick={(e) => run("translate", e.currentTarget)} className={btn}><Icon n="languages" className="h-3.5 w-3.5" />{busy === "translate" ? "جاري الترجمة…" : `ترجم من ${lang === "ar" ? "الإنجليزي" : "العربي"}`}</button>}
      {kind && <button type="button" disabled={!!busy} onClick={(e) => run("write", e.currentTarget)} className={btn}><Icon n="sparkles" className="h-3.5 w-3.5" />{busy === "write" ? "بيكتب…" : "اكتب بالـ AI"}</button>}
      {err && <span className="text-xs font-bold text-pink">{err}</span>}
    </span>
  );
}

type Tier = { name_en: string; name_ar: string; desc_en: string; desc_ar: string; price: number };
export function AiTiers({ title, venue, date }: { title: string; venue: string; date: string }) {
  const [ideas, setIdeas] = useState<Tier[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [hint, setHint] = useState("");
  const go = async () => {
    setBusy(true); setErr("");
    const r = await call({ task: "tiers", context: { event: title, venue, date, note: hint } });
    setBusy(false);
    if (r.error) setErr(r.error); else setIdeas(r.tiers ?? []);
  };
  const use = (t: Tier, btnEl: HTMLElement) => {
    const f = btnEl.closest("section")!.querySelector("form[data-new-tier]") as HTMLFormElement;
    (["name_en", "name_ar", "desc_en", "desc_ar", "price"] as const).forEach((k) => setVal(f, k, String(t[k])));
    f.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  return (
    <div className="mb-5 rounded-xl border border-turq/30 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <input value={hint} onChange={(e) => setHint(e.target.value)} placeholder="ملاحظة اختيارية (مثال: السعر الأساسي 500)" className="min-w-0 flex-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-sm outline-none focus:border-lemon" />
        <button type="button" onClick={go} disabled={busy} className={btn}><Icon n="sparkles" className="h-3.5 w-3.5" />{busy ? "بيفكر…" : "اقترح فئات بالـ AI"}</button>
      </div>
      {err && <p className="mt-2 text-xs font-bold text-pink">{err}</p>}
      {ideas.length > 0 && (
        <ul className="mt-3 space-y-2">
          {ideas.map((t, i) => (
            <li key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/5 p-3 text-sm">
              <span><b>{t.name_en}</b> / {t.name_ar} — {t.price} ج.م<span className="block text-xs text-white/50">{t.desc_en}</span></span>
              <button type="button" onClick={(e) => use(t, e.currentTarget)} className={btn}>استخدمها في الفئة الجديدة</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
