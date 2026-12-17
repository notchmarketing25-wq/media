"use client";
import { useState } from "react";
import { inputCls } from "./AdminForms";
import { VenuePlan, planLabels, type Zone } from "./VenuePlan";
import type { Seat } from "@/lib/seats";
import { INCLUSIONS } from "@/lib/inclusions";

export type TierInit = { sort_order?: number;  name_en?: string; name_ar?: string | null; desc_en?: string | null; desc_ar?: string | null; price?: number; quantity?: number; max_per_order?: number; seated?: number; seat_mode?: string; table_pricing?: string; min_guests?: number; plan_cols?: number; plan_view?: string; inc_keys?: string | null; inc_ar?: string | null; inc_en?: string | null; stage_kind?: string; stage_label?: string | null; seat_rows?: number; seat_cols?: number; color?: string; active?: number };
const sm = `${inputCls} !py-2 text-sm`;
const PRESETS = ["#1D6CFF", "#22D07A", "#34B7F1", "#8B5CF6", "#F59E0B", "#EF4444", "#EC4899", "#E5E7EB"];
const off = { autoComplete: "off", "data-lpignore": "true", "data-form-type": "other" } as const;

function Section({ n, title, hint, children, cls = "" }: { n: number; title: string; hint?: string; children: React.ReactNode; cls?: string }) {
  return (
    <section className={`rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5 ${cls}`}>
      <header className="mb-4 flex items-center gap-3"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-lemon text-xs font-black text-ink">{n}</span><div><h3 className="font-black">{title}</h3>{hint && <p className="text-xs text-white/45">{hint}</p>}</div></header>
      {children}
    </section>
  );
}
const F = ({ label, cls = "", children }: { label: string; cls?: string; children: React.ReactNode }) => <label className={`block min-w-0 text-xs font-bold text-white/60 ${cls}`}><span className="mb-1 block">{label}</span>{children}</label>;
function Choice({ name, value, def, title, sub }: { name: string; value: string; def: boolean; title: string; sub?: string }) {
  return (
    <label className="cursor-pointer"><input type="radio" name={name} value={value} defaultChecked={def} className="peer sr-only" />
      <span className="block h-full rounded-xl border border-white/15 bg-white/5 p-3 transition hover:border-white/40 peer-checked:border-lemon peer-checked:bg-lemon/10 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-lemon"><b className="block text-sm">{title}</b>{sub && <span className="mt-0.5 block text-[11px] font-medium text-white/50">{sub}</span>}</span></label>
  );
}
function Switch({ name, def, label, sub }: { name: string; def: boolean; label: string; sub?: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-3"><input type="checkbox" name={name} defaultChecked={def} className="peer sr-only" />
      <span className="relative h-6 w-11 shrink-0 rounded-full bg-white/20 transition after:absolute after:start-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:bg-lemon peer-checked:after:translate-x-5 rtl:peer-checked:after:-translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-lemon" />
      <span><b className="block text-sm">{label}</b>{sub && <span className="text-[11px] text-white/45">{sub}</span>}</span></label>
  );
}

type V = { name: string; desc: string; price: number; quantity: number; max: number; seated: boolean; mode: string; pricing: string; minGuests: number; perRow: number; view: string; stage: string; stageLabel: string; rows: number; cols: number; color: string };
const int = (x: FormDataEntryValue | null, d = 0) => { const n = Math.floor(Number(x)); return Number.isFinite(n) && n >= 0 ? n : d; };
const read = (f: HTMLFormElement): V => {
  const d = new FormData(f), s = (k: string) => String(d.get(k) ?? "");
  return { name: s("name_ar") || s("name_en"), desc: s("desc_ar") || s("desc_en"), price: Number(s("price")) || 0, quantity: int(d.get("quantity")), max: Math.max(1, int(d.get("max_per_order"), 10)), seated: d.has("seated"), mode: s("seat_mode") || "rows", pricing: s("table_pricing") || "person", minGuests: int(d.get("min_guests")), perRow: Math.min(10, int(d.get("plan_cols"))), view: s("plan_view") === "list" ? "list" : "map", stage: s("stage_kind") || "stage", stageLabel: s("stage_label"), rows: Math.min(60, int(d.get("seat_rows"))), cols: Math.min(80, int(d.get("seat_cols"))), color: s("color") || "#1D6CFF" };
};
const fmtMoney = (n: number) => `${n.toLocaleString("en-US")} ج.م`;

function buildSeats(rows: number, cols: number, mode: string): Seat[] {
  const R = Math.min(rows, mode === "rows" ? 10 : 8), C = Math.min(cols, mode === "rows" ? 24 : 10), out: Seat[] = [];
  for (let r = 1; r <= R; r++) for (let c = 1; c <= C; c++) out.push({ id: r * 1000 + c, label: mode === "rows" ? `${String.fromCharCode(64 + r)}${c}` : `T${r}-${c}`, row: r, col: c, taken: false, blocked: false });
  return out;
}

export function TierForm({ action, init, labels, isNew = false, submit, submitCls }: { action: (fd: FormData) => void; init?: TierInit; labels: Record<string, string>; isNew?: boolean; submit: string; submitCls: string }) {
  const t = init ?? {};
  const [v, setV] = useState<V>({ name: t.name_ar || t.name_en || "", desc: t.desc_ar || t.desc_en || "", price: Number(t.price) || 0, quantity: t.quantity ?? 0, max: t.max_per_order ?? 10, seated: !!t.seated, mode: t.seat_mode ?? "rows", pricing: t.table_pricing ?? "person", minGuests: t.min_guests ?? 0, perRow: t.plan_cols ?? 0, view: t.plan_view ?? "map", stage: t.stage_kind ?? "stage", stageLabel: t.stage_label ?? "", rows: t.seat_rows ?? 0, cols: t.seat_cols ?? 0, color: t.color ?? "#1D6CFF" });
  const [picked, setPicked] = useState<Record<number, number[]>>({});
  const sync = (e: React.FormEvent<HTMLFormElement> | React.ChangeEvent<HTMLFormElement>) => setV(read(e.currentTarget));
  const total = v.rows * v.cols;
  const tabled = v.mode !== "rows";
  const pricingLabel = !tabled || v.pricing === "person" ? labels.perPerson : v.pricing === "table" ? labels.perTable : labels.minSpend;
  const zone: Zone = { id: 0, name: v.name || "—", color: v.color, price: v.price, priceTag: v.price === 0 ? labels.free : `${fmtMoney(v.price)}${v.seated ? ` / ${pricingLabel}` : ""}`, seats: buildSeats(v.rows, v.cols, v.mode), mode: v.seated ? v.mode : "rows", pricing: tabled ? v.pricing : "person", max: v.max, minGuests: v.minGuests, perRow: v.perRow, view: v.view };
  const setColor = (c: string, form: HTMLElement) => { const i = form.closest("form")!.elements.namedItem("color") as HTMLInputElement; i.value = c; i.dispatchEvent(new Event("input", { bubbles: true })); };
  const hid = (x: boolean) => (x ? "" : "hidden");

  return (
    <form action={action} autoComplete="off" onInput={sync} onChange={sync} {...(isNew ? { "data-new-tier": "" } : {})} className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="space-y-4">
        <Section n={1} title="بيانات الفئة" hint="الاسم والوصف اللي بيظهر للعميل">
          <div className="grid gap-3 md:grid-cols-2">
            <F label="الاسم (English) *"><input {...off} name="name_en" defaultValue={t.name_en} placeholder="e.g. VIP" required className={sm} /></F>
            <F label="الاسم (عربي)"><input {...off} name="name_ar" defaultValue={t.name_ar ?? ""} placeholder="مثال: في آي بي" dir="rtl" className={sm} /></F>
            <F label="الوصف (English)"><input {...off} name="desc_en" defaultValue={t.desc_en ?? ""} placeholder="What's included" className={sm} /></F>
            <F label="الوصف (عربي)"><input {...off} name="desc_ar" defaultValue={t.desc_ar ?? ""} placeholder="إيه اللي بتشمله" dir="rtl" className={sm} /></F>
          </div>
        </Section>

        <Section n={2} title="السعر والإتاحة">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <F label="السعر (ج.م) *"><input {...off} name="price" type="number" step="any" min="0" defaultValue={t.price ?? ""} placeholder="0" required className={sm} /></F>
            <F label="الكمية (0 = مفتوح)"><input {...off} name="quantity" type="number" min="0" defaultValue={t.quantity ?? ""} placeholder="0" className={`${sm} ${v.seated ? "opacity-40" : ""}`} /></F>
            <F label="أقصى عدد في الطلب"><input {...off} name="max_per_order" type="number" min="1" defaultValue={t.max_per_order ?? 10} className={sm} /></F>
            <F label="الترتيب (الأصغر الأول = الأقرب للمسرح)"><input {...off} name="sort_order" type="number" defaultValue={t.sort_order ?? 0} className={sm} /></F>
          </div>
          <div className="mt-4"><Switch name="active" def={init ? !!t.active : true} label="ظاهرة للعملاء" sub="لو اتقفلت الفئة بتختفي من الموقع والحجوزات القديمة تفضل زي ما هي" /></div>
        </Section>

        <Section n={3} title="المقاعد والخريطة" hint="فعّلها لو العميل بيختار مقعده أو تربيزته">
          <Switch name="seated" def={!!t.seated} label="مقاعد محددة (خريطة مقاعد)" sub="الكمية بتتحسب تلقائيًا من الصفوف × المقاعد" />
          <div className={`mt-5 space-y-5 ${hid(v.seated)}`}>
            <div><p className="mb-2 text-xs font-bold text-white/60">شكل التوزيع</p>
              <div className="grid gap-2 sm:grid-cols-3">
                <Choice name="seat_mode" value="rows" def={(t.seat_mode ?? "rows") === "rows"} title="🪑 صفوف كراسي" sub="مسرح / سينما" />
                <Choice name="seat_mode" value="tables" def={t.seat_mode === "tables"} title="⚪ تربيزات" sub="كراسي حوالين تربيزة" />
                <Choice name="seat_mode" value="lounge" def={t.seat_mode === "lounge"} title="🛋️ لاونج" sub="كنب + كراسي" />
              </div></div>
            <div className={hid(tabled)}><p className="mb-2 text-xs font-bold text-white/60">طريقة العرض للعميل</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <Choice name="plan_view" value="map" def={(t.plan_view ?? "map") === "map"} title="🗺️ خريطة" sub="التربيزات والكراسي مرسومة على القاعة" />
                <Choice name="plan_view" value="list" def={t.plan_view === "list"} title="🔢 أرقام التربيزات فقط" sub="من غير خريطة — العميل يختار رقم التربيزة (1، 2، 3…)" />
              </div></div>
            <div className={hid(tabled)}><p className="mb-2 text-xs font-bold text-white/60">التسعير</p>
              <div className="grid gap-2 sm:grid-cols-3">
                <Choice name="table_pricing" value="person" def={(t.table_pricing ?? "person") === "person"} title="سعر للفرد" sub="كل كرسي لوحده" />
                <Choice name="table_pricing" value="table" def={t.table_pricing === "table"} title="سعر للتربيزة" sub="التربيزة كلها بسعر ثابت" />
                <Choice name="table_pricing" value="minimum" def={t.table_pricing === "minimum"} title="حد أدنى للصرف" sub="Minimum spend للتربيزة" />
              </div>
              <div className="mt-3 grid max-w-xl gap-3 sm:grid-cols-2"><F label="كام تربيزة في الصف؟ (0 = تلقائي)"><input {...off} name="plan_cols" type="number" min="0" max="10" defaultValue={t.plan_cols ?? 0} placeholder="مثال 4" className={sm} /></F><F label="أقل عدد أفراد للتربيزة (0 = بدون)"><input {...off} name="min_guests" type="number" min="0" max="50" defaultValue={t.min_guests ?? 0} className={sm} /></F></div></div>
            <div className="grid gap-3 sm:grid-cols-3">
              <F label={v.mode === "lounge" ? "عدد اللاونجات" : tabled ? "عدد التربيزات" : "عدد الصفوف"}><input {...off} name="seat_rows" type="number" min="0" max="60" defaultValue={t.seat_rows || ""} placeholder="مثال 10" className={sm} /></F>
              <F label={v.mode === "lounge" ? "مقاعد كل لاونج (كنب + كراسي)" : tabled ? "كراسي كل تربيزة" : "مقاعد كل صف"}><input {...off} name="seat_cols" type="number" min="0" max="80" defaultValue={t.seat_cols || ""} placeholder="مثال 20" className={sm} /></F>
              {v.mode === "lounge" && <p className="text-[11px] font-bold text-white/50 sm:col-span-3">اللاونج: نص المقاعد كنب والنص التاني كراسي — مثال 6 مقاعد = 3 كنب + 3 كراسي.</p>}
              <div className="self-end rounded-xl border border-dashed border-white/20 px-3 py-2 text-center text-sm"><span className="text-white/50">الإجمالي: </span><b className="text-lemon">{total || "—"}</b> <span className="text-xs text-white/50">مقعد</span></div>
            </div>
          </div>
        </Section>

        <Section n={4} title="المشمول في السعر" hint="أكل وشرب وخدمات داخلة في سعر الفرد/التربيزة — بتظهر للعميل في صفحة الحجز" cls={""}>
          <p className="mb-2 text-xs font-bold text-white/60">اختار المشمول</p>
          <div className="flex flex-wrap gap-2">
            {INCLUSIONS.map((i) => <label key={i.key} className="flex cursor-pointer items-center gap-2 rounded-full border border-white/20 px-3 py-2 text-sm font-bold has-[:checked]:border-lemon has-[:checked]:bg-lemon/10"><input type="checkbox" name="inc" value={i.key} defaultChecked={String(t.inc_keys ?? "").split(",").includes(i.key)} className="accent-pink" />{i.emoji} {i.ar}</label>)}
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <F label="مشمولات إضافية بالعربي (كل سطر = بند)"><textarea {...off} name="inc_ar" rows={3} defaultValue={t.inc_ar ?? ""} placeholder={"مثال:\nزجاجة مياه كبيرة\nمنطقة تصوير"} className={sm} /></F>
            <F label="Extra items in English (one per line)"><textarea {...off} name="inc_en" rows={3} defaultValue={t.inc_en ?? ""} placeholder={"e.g.\nLarge water bottle\nPhoto corner"} className={sm} dir="ltr" /></F>
          </div>
        </Section>

        <Section n={5} title="المظهر" hint="اللون وإيه اللي قدام المقاعد في الخريطة" cls={""}>
          <div className="grid gap-4 md:grid-cols-2">
            <div><p className="mb-2 text-xs font-bold text-white/60">لون الفئة</p>
              <div className="flex flex-wrap items-center gap-2">
                {PRESETS.map((c) => <button key={c} type="button" onClick={(e) => setColor(c, e.currentTarget)} aria-label={c} className={`h-8 w-8 rounded-full border-2 transition hover:scale-110 ${v.color.toLowerCase() === c.toLowerCase() ? "border-white" : "border-transparent"}`} style={{ background: c }} />)}
                <input name="color" type="color" defaultValue={t.color ?? "#1D6CFF"} className="h-8 w-12 cursor-pointer rounded-lg bg-transparent" />
              </div></div>
            <div className={hid(v.seated)}><p className="mb-2 text-xs font-bold text-white/60">اللي قدام المقاعد</p>
              <div className="flex flex-wrap gap-2">
                {([["stage", "مسرح"], ["screen", "شاشة"], ["pitch", "ملعب"], ["runway", "ممشى"], ["custom", "نص مخصص"], ["none", "بدون"]] as const).map(([k, n]) => (
                  <label key={k} className="cursor-pointer"><input type="radio" name="stage_kind" value={k} defaultChecked={(t.stage_kind ?? "stage") === k} className="peer sr-only" /><span className="block rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-black transition peer-checked:border-lemon peer-checked:bg-lemon peer-checked:text-ink peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-lemon">{n}</span></label>
                ))}
              </div>
              <div className={`mt-3 ${hid(v.stage === "custom")}`}><F label="النص المخصص"><input {...off} name="stage_label" defaultValue={t.stage_label ?? ""} maxLength={50} placeholder="مثال: المنصة الرئيسية" className={sm} /></F></div></div>
          </div>
        </Section>
      </div>

      <aside className="space-y-3 xl:sticky xl:top-4">
        <div className="rounded-2xl border border-white/10 bg-black/30 p-3">
          <p className="mb-3 flex items-center gap-2 px-1 text-xs font-black uppercase tracking-widest text-lemon"><span className="relative flex h-2.5 w-2.5"><i className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lemon opacity-75" /><i className="relative inline-flex h-2.5 w-2.5 rounded-full bg-lemon" /></span>معاينة مباشرة <span className="font-medium normal-case tracking-normal text-white/40">· زي ما العميل هيشوفها</span></p>
          {v.seated && total > 0 ? (
            <>
              <VenuePlan fmt={fmtMoney} stageKind={v.stage} stageLabel={v.stageLabel || undefined} zones={[zone]} picked={picked} onSet={(_, ids, on) => setPicked((p) => { const cur = p[0] ?? []; return { 0: on ? [...new Set([...cur, ...ids])] : cur.filter((i) => !ids.includes(i)) }; })} labels={planLabels(labels)} />
              {(v.rows > (tabled ? 8 : 10) || v.cols > (tabled ? 10 : 24)) && <p className="mt-2 px-1 text-[11px] text-white/40">المعاينة مصغّرة — الخريطة الفعلية فيها {v.rows} × {v.cols}.</p>}
            </>
          ) : v.seated ? <p className="rounded-xl border border-dashed border-white/20 p-6 text-center text-sm text-white/50">اكتب عدد الصفوف/التربيزات والمقاعد وهتظهر الخريطة هنا.</p> : (
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4" style={{ borderTop: `4px solid ${v.color}` }}>
              <div className="flex items-start justify-between gap-3"><div><h4 className="font-display text-lg font-black">{v.name || "اسم الفئة"}</h4>{v.desc && <p className="mt-1 text-sm text-white/60">{v.desc}</p>}</div><p className="shrink-0 font-black">{v.price === 0 ? labels.free : fmtMoney(v.price)}</p></div>
              <div className="mt-4 flex items-center justify-between text-xs font-bold text-white/50"><span>{v.quantity > 0 ? `${v.quantity} ${labels.left}` : "∞"}</span><span className="flex items-center gap-2"><i className="grid h-8 w-8 place-items-center rounded-full border border-white/25 text-lg">−</i><b>0</b><i className="grid h-8 w-8 place-items-center rounded-full text-lg text-ink" style={{ background: v.color }}>+</i></span></div>
            </div>
          )}
        </div>
        <button className={`w-full rounded-full py-2.5 text-sm font-black ${submitCls}`}>{submit}</button>
      </aside>
    </form>
  );
}
