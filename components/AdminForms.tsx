"use client";
import { useActionState, useState } from "react";
import type { Field } from "@/lib/resources";
import { GalleryField, ImageField } from "./MediaUI";
import { AiBar } from "./AiTools";
import { changeMyPassword, login, saveRecord, saveUser } from "@/app/admin/actions";

export const inputCls = "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 outline-none focus:border-lemon";
type St = null | { error?: string; ok?: string };

export function LoginForm() {
  const [st, action, pending] = useActionState(login, null as St);
  return (
    <form action={action} className="space-y-4">
      <input name="email" type="email" placeholder="الإيميل" required autoFocus className={inputCls} dir="ltr" />
      <input name="password" type="password" placeholder="كلمة السر" required className={inputCls} dir="ltr" />
      {st?.error && <p className="text-sm text-pink">{st.error}</p>}
      <button disabled={pending} className="w-full rounded-full bg-pink py-3 font-black disabled:opacity-50">دخول</button>
    </form>
  );
}

const WRITE: Record<string, string> = { "events.desc": "event_desc", "events.entry_rules": "entry_rules", "events.payment_info": "payment_info", "news.body": "news_body", "news.excerpt": "news_excerpt", "ads.text": "ad_text", "sponsor_packages.benefits": "sponsor_benefits" };
export function ResourceForm({ resKey, id, fields, values, lookups, ai }: {
  resKey: string; id: number | null; fields: Field[]; values: Record<string, string | number | null>; lookups: Record<string, { id: number; label: string }[]>; ai?: boolean;
}) {
  const [st, action, pending] = useActionState(saveRecord.bind(null, resKey, id), null as St);
  const groups = [...new Set(fields.map((f) => f.group))];
  const [tab, setTab] = useState(groups[0]);
  // لو حقل مطلوب فاضي في تاب مخفي، نفتح التاب ده
  const onInvalid = (e: React.FormEvent<HTMLFormElement>) => { const g = (e.target as HTMLElement).closest<HTMLElement>("[data-group]")?.dataset.group; if (g) setTab(g); };
  return (
    <form action={action} onInvalidCapture={onInvalid} className="space-y-6">
      <div className="flex gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.03] p-1.5" role="tablist">
        {groups.map((g) => (
          <button key={g} type="button" role="tab" aria-selected={tab === g} onClick={() => setTab(g)}
            className={`shrink-0 rounded-xl px-4 py-2 text-sm font-black transition ${tab === g ? "bg-pink text-white shadow-lg" : "text-white/60 hover:bg-white/10"}`}>{g}</button>
        ))}
      </div>
      {groups.map((g) => (
        <div key={g} data-group={g} hidden={tab !== g} className="rounded-2xl border border-white/10 bg-white/[0.02] p-5 md:p-6">
          <div className="grid gap-5 md:grid-cols-2">
            {fields.filter((f) => f.group === g).map((f) => {
              const v = values[f.name] ?? "";
              return (
                <label key={f.name} className={`block ${f.wide ? "md:col-span-2" : ""}`}>
                  {f.type === "multicheck" ? (
                    <>
                      <span className="mb-2 block text-sm font-bold text-white/70">{f.label}</span>
                      <span className="flex flex-wrap gap-x-6 gap-y-2">
                        {f.options!.map((o) => (
                          <span key={o.value} className="flex items-center gap-2 text-sm font-bold">
                            <input type="checkbox" name={f.name} value={o.value} defaultChecked={String(v).split(",").includes(o.value)} className="h-5 w-5 accent-pink" />{o.label}
                          </span>
                        ))}
                      </span>
                    </>
                  ) : f.type === "image" ? (
                    <><span className="mb-2 block text-sm font-bold text-white/70">{f.label}</span><ImageField name={f.name} defaultValue={String(v)} /></>
                  ) : f.type === "gallery" ? (
                    <><span className="mb-2 block text-sm font-bold text-white/70">{f.label}</span><GalleryField name={f.name} defaultValue={String(v)} /></>
                  ) : f.type === "checkbox" ? (
                    <span className="flex items-center gap-2 pt-6 text-sm font-bold"><input type="checkbox" name={f.name} defaultChecked={!!Number(v)} className="h-5 w-5 accent-pink" />{f.label}</span>
                  ) : (
                    <>
                      <span className="mb-1 block text-sm font-bold text-white/70">{f.label}{f.required && <b className="text-pink"> *</b>}</span>
                      {f.type === "textarea" ? (
                        <textarea name={f.name} defaultValue={String(v)} rows={f.name.startsWith("body") ? 10 : 3} dir={f.rtl ? "rtl" : "ltr"} className={inputCls} />
                      ) : f.type === "select" ? (
                        <select name={f.name} defaultValue={String(v)} className={inputCls}>
                          {f.optionsFrom && <option value="">— بدون —</option>}
                          {f.optionsFrom ? lookups[f.optionsFrom].map((c) => <option key={c.id} value={c.id}>{c.label}</option>) : f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      ) : (
                        <input name={f.name} defaultValue={f.type === "datetime" ? String(v).replace(" ", "T").slice(0, 16) : String(v)}
                          type={f.type === "datetime" ? "datetime-local" : f.type === "number" ? "number" : "text"} step={f.type === "number" ? "any" : undefined}
                          required={f.required} dir={f.rtl ? "rtl" : f.type === "url" ? "ltr" : undefined} className={inputCls} />
                      )}
                      {ai && (f.type === "text" || f.type === "textarea") && /_(en|ar)$/.test(f.name) && (() => {
                        const base = f.name.replace(/_(en|ar)$/, ""), other = f.name.endsWith("_en") ? `${base}_ar` : `${base}_en`;
                        return <AiBar name={f.name} other={fields.some((z) => z.name === other) ? other : undefined} kind={WRITE[`${resKey}.${base}`]} />;
                      })()}
                      {f.help && <span className="mt-1 block text-xs text-white/40">{f.help}</span>}
                    </>
                  )}
                </label>
              );
            })}
          </div>
        </div>
      ))}
      <div className="sticky bottom-3 z-30 flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-ink/90 p-3 backdrop-blur">
        <button disabled={pending} className="rounded-full bg-pink px-8 py-2.5 font-black disabled:opacity-50">{pending ? "جاري الحفظ…" : "حفظ"}</button>
        {st?.error && <p className="pop text-sm font-bold text-pink">{st.error}</p>}
        <span className="ms-auto hidden text-xs text-white/40 sm:block">{groups.indexOf(tab) + 1} / {groups.length} — {tab}</span>
      </div>
    </form>
  );
}

export function UserForm({ id, v }: { id: number | null; v: { name: string; email: string; role: string; active: number } }) {
  const [st, action, pending] = useActionState(saveUser.bind(null, id), null as St);
  return (
    <form action={action} className="max-w-xl space-y-4">
      <input name="name" defaultValue={v.name} placeholder="الاسم" required className={inputCls} />
      <input name="email" type="email" defaultValue={v.email} placeholder="الإيميل" required className={inputCls} dir="ltr" />
      <input name="password" type="password" placeholder={id ? "كلمة سر جديدة (اتركها فاضية لو مش هتغيّرها)" : "كلمة السر (8 حروف على الأقل)"} className={inputCls} dir="ltr" />
      <select name="role" defaultValue={v.role} className={inputCls}>
        <option value="editor">محرر — يدير المحتوى فقط</option>
        <option value="admin">مدير — صلاحيات كاملة</option>
      </select>
      <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="active" defaultChecked={!!v.active} className="h-5 w-5 accent-pink" />الحساب مفعّل</label>
      {st?.error && <p className="text-sm font-bold text-pink">{st.error}</p>}
      <button disabled={pending} className="rounded-full bg-pink px-8 py-3 font-black disabled:opacity-50">حفظ</button>
    </form>
  );
}

export function PasswordForm() {
  const [st, action, pending] = useActionState(changeMyPassword, null as St);
  return (
    <form action={action} className="max-w-md space-y-4">
      <input name="current" type="password" placeholder="كلمة السر الحالية" required className={inputCls} dir="ltr" />
      <input name="next" type="password" placeholder="كلمة السر الجديدة (8+)" required className={inputCls} dir="ltr" />
      {st?.error && <p className="text-sm font-bold text-pink">{st.error}</p>}
      {st?.ok && <p className="text-sm font-bold text-turq">{st.ok}</p>}
      <button disabled={pending} className="rounded-full bg-pink px-8 py-3 font-black disabled:opacity-50">تغيير</button>
    </form>
  );
}

export function Confirm({ action, label, message, className = "" }: { action: () => Promise<void>; label: string; message: string; className?: string }) {
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(message)) e.preventDefault(); }}>
      <button className={className || "text-sm font-bold text-pink hover:underline"}>{label}</button>
    </form>
  );
}
