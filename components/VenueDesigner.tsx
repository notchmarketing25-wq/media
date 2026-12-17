"use client";
import { useState } from "react";
import { VenuePlan, planLabels, sampleSeats, type PlanLayout, type Side, type Zone } from "./VenuePlan";

export type DTier = { id: number; name: string; color: string; price: number; rows: number; cols: number; mode: string; pricing: string; minGuests: number; perRow?: number; stageKind: string; stageLabel: string; area: string; weight?: number; sections: { area: string; count: number }[] };
const SIDES: [Side, string][] = [["top", "فوق"], ["left", "شمال"], ["right", "يمين"], ["bottom", "تحت"]];
const AREAS: [string, string][] = [["left", "شمال"], ["center", "وسط"], ["right", "يمين"], ["full", "كامل العرض"]];
const fmtMoney = (n: number) => `${n.toLocaleString("en-US")} ج.م`;

function SidePick({ name, value, onChange, disabled }: { name: string; value: Side; onChange: (s: Side) => void; disabled?: Side }) {
  return (
    <div className="grid grid-cols-3 grid-rows-3 gap-1.5" style={{ direction: "ltr" }}>
      {SIDES.map(([s, l]) => (
        <button key={s} type="button" disabled={disabled === s} onClick={() => onChange(s)} aria-pressed={value === s}
          className={`rounded-lg border px-2 py-2 text-xs font-black transition disabled:cursor-not-allowed disabled:opacity-25 ${value === s ? "border-lemon bg-lemon text-ink" : "border-white/20 hover:border-white/50"}`}
          style={{ gridColumn: s === "left" ? 1 : s === "right" ? 3 : 2, gridRow: s === "top" ? 1 : s === "bottom" ? 3 : 2 }}>{l}</button>
      ))}
      <div className="col-start-2 row-start-2 grid place-items-center rounded-lg border border-dashed border-white/15 text-[10px] text-white/30">القاعة</div>
      <input type="hidden" name={name} value={value} />
    </div>
  );
}

export function VenueDesigner({ action, tiers, stageSide, entranceSide, labels }: { action: (fd: FormData) => void; tiers: DTier[]; stageSide: string; entranceSide: string; labels: Record<string, string> }) {
  const [stage, setStage] = useState<Side>((stageSide as Side) || "top");
  const [ent, setEnt] = useState<Side>((entranceSide as Side) || "bottom");
  const [list, setList] = useState(tiers);
  const [picked, setPicked] = useState<Record<number, number[]>>({});
  const move = (i: number, d: number) => setList((l) => { const n = [...l], j = i + d; if (j < 0 || j >= n.length) return l; [n[i], n[j]] = [n[j], n[i]]; return n; });
  const setWeight = (id: number, w: number) => setList((l) => l.map((t) => (t.id === id ? { ...t, weight: w } : t)));
  const setArea = (id: number, a: string) => setList((l) => l.map((t) => (t.id === id ? { ...t, area: a } : t)));
  const setSplit = (id: number, n: number) => setList((l) => l.map((t) => {
    if (t.id !== id) return t;
    if (n < 2) return { ...t, sections: [] };
    const areas = n === 2 ? ["left", "right"] : ["left", "center", "right"], per = Math.max(1, Math.floor(t.rows / n));
    return { ...t, sections: areas.map((a) => ({ area: a, count: per })) };
  }));
  const setSec = (id: number, i: number, patch: Partial<{ area: string; count: number }>) => setList((l) => l.map((t) => (t.id === id ? { ...t, sections: t.sections.map((s, j) => (j === i ? { ...s, ...patch } : s)) } : t)));
  const unit = (t: DTier) => (t.mode === "lounge" ? "لاونج" : t.mode === "tables" ? "تربيزة" : "صف");
  const tabledOf = (t: DTier) => t.mode !== "rows";
  const zones: Zone[] = list.map((t) => ({ id: t.id, name: t.name, color: t.color, price: t.price, area: t.area, sections: t.sections, seats: sampleSeats(t.rows, t.cols, t.mode), perRow: t.perRow ?? 0, weight: t.weight ?? 1, mode: t.mode, pricing: tabledOf(t) ? t.pricing : "person", max: 10, minGuests: t.minGuests, priceTag: t.price === 0 ? labels.free : fmtMoney(t.price) }));
  const layout: PlanLayout = { stage, entrance: ent };
  const changeStage = (s: Side) => { setStage(s); if (ent === s) setEnt(s === "bottom" ? "top" : "bottom"); };
  const stageKind = tiers[0]?.stageKind ?? "stage";

  return (
    <form action={action} className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <input type="hidden" name="order" value={JSON.stringify(list.map((t) => ({ id: t.id, weight: t.weight ?? 1, area: t.area, sections: t.sections.length > 1 ? t.sections : [] })))} />
      <div className="space-y-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <h3 className="font-black">🎭 المسرح والمدخل</h3>
          <p className="mb-4 text-xs text-white/50">الاتجاهات زي ما العميل شايفها على الشاشة: «شمال» و«يمين» بتتحسب لواحد واقف قدام المسرح.</p>
          <div className="grid gap-6 sm:grid-cols-2">
            <div><p className="mb-2 text-xs font-bold text-white/60">المسرح فين؟</p><SidePick name="stage_side" value={stage} onChange={changeStage} /></div>
            <div><p className="mb-2 text-xs font-bold text-white/60">الدخول منين؟</p><SidePick name="entrance_side" value={ent} onChange={setEnt} disabled={stage} /></div>
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
          <h3 className="font-black">🪑 مكان كل فئة</h3>
          <p className="mb-4 text-xs text-white/50">الفئات اللي مكانها (شمال / وسط / يمين) وجنب بعض بتتحط في نفس الصف. «كامل العرض» بياخد صف لوحده. فوق = الأقرب للمسرح لو المسرح فوق.</p>
          <ul className="space-y-2">
            {list.map((t, i) => (
              <li key={t.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 p-3" style={{ borderInlineStart: `4px solid ${t.color}` }}>
                <span className="flex items-center gap-1"><button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="فوق" className="grid h-7 w-7 place-items-center rounded-lg bg-white/10 disabled:opacity-25">▲</button><button type="button" onClick={() => move(i, 1)} disabled={i === list.length - 1} aria-label="تحت" className="grid h-7 w-7 place-items-center rounded-lg bg-white/10 disabled:opacity-25">▼</button></span>
                <span className="min-w-[6rem] flex-1 font-black">{t.name}<span className="block text-[11px] font-medium text-white/40">{t.mode === "lounge" ? "لاونج" : t.mode === "tables" ? "تربيزات" : "كراسي"} · {t.rows}×{t.cols}</span></span>
                <span className={`flex gap-1 ${t.sections.length > 1 ? "hidden" : ""}`} style={{ direction: "ltr" }}>{AREAS.map(([a, l]) => <button key={a} type="button" onClick={() => setArea(t.id, a)} aria-pressed={t.area === a} className={`rounded-full border px-3 py-1 text-xs font-black ${t.area === a ? "border-lemon bg-lemon text-ink" : "border-white/20 hover:border-white/50"}`}>{l}</button>)}</span>
                <span className="flex items-center gap-1 text-[11px] font-bold text-white/50" title="نسبة عرض العمود جنب باقي الأعمدة في نفس الصف">العرض
                  {[1, 2, 3, 4].map((w) => <button key={w} type="button" onClick={() => setWeight(t.id, w)} aria-pressed={(t.weight ?? 1) === w} className={`h-7 w-7 rounded-lg border text-xs font-black ${(t.weight ?? 1) === w ? "border-lemon bg-lemon text-ink" : "border-white/20 hover:border-white/50"}`}>{w}×</button>)}</span>
                <div className="basis-full border-t border-white/10 pt-3">
                  <p className="mb-2 text-xs font-bold text-white/60">تقسيم الفئة لأقسام (مثال: {unit(t)} شمال وآخر يمين)</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {[1, 2, 3].map((n) => <button key={n} type="button" onClick={() => setSplit(t.id, n)} aria-pressed={Math.max(1, t.sections.length) === n} className={`rounded-full border px-3 py-1 text-xs font-black ${Math.max(1, t.sections.length) === n ? "border-lemon bg-lemon text-ink" : "border-white/20 hover:border-white/50"}`}>{n === 1 ? "بدون تقسيم" : `${n} أقسام`}</button>)}
                  </div>
                  {t.sections.length > 1 && (
                    <ul className="mt-3 grid gap-2">
                      {t.sections.map((s, i) => {
                        const last = i === t.sections.length - 1, used = t.sections.slice(0, i).reduce((n, x) => n + x.count, 0);
                        return (
                          <li key={i} className="rounded-xl bg-white/[0.04] p-2.5">
                            <div className="flex gap-1" style={{ direction: "ltr" }}>{AREAS.filter(([a]) => a !== "full").map(([a, l]) => <button key={a} type="button" onClick={() => setSec(t.id, i, { area: a })} aria-pressed={s.area === a} className={`flex-1 rounded-full border px-2 py-1 text-[11px] font-black ${s.area === a ? "border-lemon bg-lemon text-ink" : "border-white/20"}`}>{l}</button>)}</div>
                            <label className="mt-2 flex items-center justify-between gap-2 text-[11px] font-bold text-white/60">عدد ال{unit(t)}
                              {last ? <b className="text-white">{Math.max(0, t.rows - used)}</b> : <input type="number" min="1" max={Math.max(1, t.rows - used - 1)} value={s.count} onChange={(e) => setSec(t.id, i, { count: Math.max(1, Number(e.target.value) || 1) })} className="w-16 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-center text-white" />}
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
        <button className="w-full rounded-full bg-lemon py-3 font-black text-ink">حفظ تصميم القاعة</button>
      </div>
      <div className="rounded-2xl border border-white/10 bg-black/30 p-3 xl:sticky xl:top-4">
        <p className="mb-3 flex items-center gap-2 px-1 text-xs font-black uppercase tracking-widest text-lemon"><span className="relative flex h-2.5 w-2.5"><i className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lemon opacity-75" /><i className="relative inline-flex h-2.5 w-2.5 rounded-full bg-lemon" /></span>معاينة مباشرة للقاعة</p>
        <VenuePlan layout={layout} dir="rtl" fmt={fmtMoney} stageKind={stageKind} stageLabel={tiers[0]?.stageLabel || undefined} zones={zones} picked={picked} onSet={(id, ids, on) => setPicked((p) => { const cur = p[id] ?? []; return { ...p, [id]: on ? [...new Set([...cur, ...ids])] : cur.filter((x) => !ids.includes(x)) }; })} labels={planLabels(labels)} />
      </div>
    </form>
  );
}
