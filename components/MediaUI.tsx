"use client";
import { useCallback, useEffect, useState } from "react";

type Item = { id: number; filename: string; size: number };
const url = (id: number) => `/media/${id}`;

// يصغّر الصورة (حد أقصى 2000px) ويحوّلها WebP قبل الرفع — أسرع وأخف على السيرفر
export async function prepare(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/webp", 0.86));
    if (blob && blob.size < file.size) return new File([blob], file.name.replace(/\.\w+$/, "") + ".webp", { type: "image/webp" });
  } catch { /* نرفع الأصل */ }
  return file;
}

async function upload(files: FileList | File[], onDone: (i: Item) => void, onErr: (m: string) => void) {
  for (const f of Array.from(files)) {
    const fd = new FormData();
    fd.append("file", await prepare(f));
    const r = await fetch("/api/admin/media", { method: "POST", body: fd });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) onErr(`${f.name}: ${j.error ?? "فشل الرفع"}`); else onDone(j);
  }
}

function useLibrary() {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const load = useCallback(async () => { const r = await fetch("/api/admin/media"); if (r.ok) setItems((await r.json()).items); }, []);
  useEffect(() => { load(); }, [load]);
  const add = async (files: FileList | File[] | null) => {
    if (!files || !files.length) return;
    setBusy(true); setErr("");
    await upload(files, () => {}, setErr);
    await load(); setBusy(false);
  };
  return { items, busy, err, add, load };
}

const dropCls = "flex cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-white/25 p-5 text-sm font-bold hover:border-lemon";

function Modal({ multiple, onClose, onPick }: { multiple: boolean; onClose: () => void; onPick: (urls: string[]) => void }) {
  const lib = useLibrary();
  const [sel, setSel] = useState<number[]>([]);
  const toggle = (id: number) => (multiple ? setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])) : onPick([url(id)]));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-white/15 bg-ink p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-black">مكتبة الصور</h3><button type="button" onClick={onClose} className="text-2xl">×</button></div>
        <label className={dropCls}>{lib.busy ? "جاري الرفع…" : "＋ ارفع صور جديدة (JPG / PNG / WebP)"}
          <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => lib.add(e.target.files)} /></label>
        {lib.err && <p className="mt-2 text-sm font-bold text-pink">{lib.err}</p>}
        <div className="mt-4 grid grid-cols-3 gap-3 md:grid-cols-5">
          {lib.items.map((m) => (
            <button type="button" key={m.id} onClick={() => toggle(m.id)} className={`relative aspect-square overflow-hidden rounded-xl border-2 ${sel.includes(m.id) ? "border-lemon" : "border-transparent"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url(m.id)} alt={m.filename} className="h-full w-full object-cover" loading="lazy" />
              {sel.includes(m.id) && <span className="absolute end-1 top-1 rounded-full bg-lemon px-2 text-xs font-black text-ink">{sel.indexOf(m.id) + 1}</span>}
            </button>
          ))}
          {lib.items.length === 0 && <p className="col-span-full text-sm text-white/40">المكتبة فاضية. ارفع أول صورة.</p>}
        </div>
        {multiple && <button type="button" disabled={!sel.length} onClick={() => onPick(sel.map(url))} className="mt-5 rounded-full bg-pink px-6 py-2 font-black disabled:opacity-40">إضافة المحدد ({sel.length})</button>}
      </div>
    </div>
  );
}

export function ImageField({ name, defaultValue }: { name: string; defaultValue: string }) {
  const [v, setV] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  return (
    <div>
      <input type="hidden" name={name} value={v} />
      <div className="flex items-center gap-4">
        {v ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={v} alt="" className="h-24 w-36 rounded-xl border border-white/15 object-cover" /> : <div className="flex h-24 w-36 items-center justify-center rounded-xl border border-dashed border-white/20 text-xs text-white/40">بدون صورة</div>}
        <div className="flex flex-col gap-2 text-sm font-bold">
          <button type="button" onClick={() => setOpen(true)} className="rounded-full bg-white/10 px-4 py-1.5 hover:bg-white/20">اختيار من المكتبة</button>
          {v && <button type="button" onClick={() => setV("")} className="text-start text-pink">إزالة</button>}
        </div>
      </div>
      {open && <Modal multiple={false} onClose={() => setOpen(false)} onPick={([u]) => { setV(u); setOpen(false); }} />}
    </div>
  );
}

export function GalleryField({ name, defaultValue }: { name: string; defaultValue: string }) {
  const parse = (s: string): string[] => { try { const a = JSON.parse(s); return Array.isArray(a) ? a.filter((x) => typeof x === "string") : []; } catch { return []; } };
  const [list, setList] = useState<string[]>(parse(defaultValue));
  const [open, setOpen] = useState(false);
  const move = (i: number, d: number) => setList((l) => { const n = [...l]; const j = i + d; if (j < 0 || j >= n.length) return l; [n[i], n[j]] = [n[j], n[i]]; return n; });
  return (
    <div>
      <input type="hidden" name={name} value={list.length ? JSON.stringify(list) : ""} />
      <div className="flex flex-wrap gap-3">
        {list.map((u, i) => (
          <div key={u + i} className="w-28">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="" className="h-20 w-28 rounded-lg border border-white/15 object-cover" />
            <div className="mt-1 flex justify-between text-xs font-bold">
              <button type="button" onClick={() => move(i, -1)}>→</button>
              <button type="button" onClick={() => setList(list.filter((_, k) => k !== i))} className="text-pink">حذف</button>
              <button type="button" onClick={() => move(i, 1)}>←</button>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => setOpen(true)} className="flex h-20 w-28 items-center justify-center rounded-lg border-2 border-dashed border-white/25 text-xs font-bold hover:border-lemon">＋ إضافة صور</button>
      </div>
      {open && <Modal multiple onClose={() => setOpen(false)} onPick={(urls) => { setList((l) => [...l, ...urls.filter((u) => !l.includes(u))]); setOpen(false); }} />}
    </div>
  );
}

export function MediaManager() {
  const lib = useLibrary();
  const [copied, setCopied] = useState<number | null>(null);
  const del = async (id: number) => { if (!confirm("حذف الصورة؟ لو مستخدمة في فعالية هتختفي منها.")) return; await fetch(`/api/admin/media/${id}`, { method: "DELETE" }); lib.load(); };
  return (
    <div>
      <label className={dropCls}>{lib.busy ? "جاري الرفع…" : "＋ ارفع صور (ممكن أكتر من صورة مرة واحدة)"}
        <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => lib.add(e.target.files)} /></label>
      {lib.err && <p className="mt-2 text-sm font-bold text-pink">{lib.err}</p>}
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-5">
        {lib.items.map((m) => (
          <div key={m.id} className="overflow-hidden rounded-xl border border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url(m.id)} alt={m.filename} className="aspect-square w-full object-cover" loading="lazy" />
            <div className="p-2 text-xs">
              <p className="truncate text-white/60">{m.filename}</p>
              <p className="text-white/40">{Math.round(m.size / 1024)} KB</p>
              <div className="mt-1 flex justify-between font-bold">
                <button type="button" onClick={() => { navigator.clipboard.writeText(location.origin + url(m.id)); setCopied(m.id); }} className="text-turq">{copied === m.id ? "تم النسخ ✓" : "نسخ الرابط"}</button>
                <button type="button" onClick={() => del(m.id)} className="text-pink">حذف</button>
              </div>
            </div>
          </div>
        ))}
        {lib.items.length === 0 && <p className="col-span-full text-sm text-white/40">لسه مفيش صور.</p>}
      </div>
    </div>
  );
}
