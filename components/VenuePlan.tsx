"use client";
import { useEffect, useState } from "react";
import type { Seat } from "@/lib/seats";
import { StageBar } from "./SeatPicker";

// خريطة واحدة للمكان كله: كل الفئات (VIP / Regular / لاونج …) في نفس الـ plan بألوانها،
// والعميل يختار طاولة كاملة أو كراسي منفصلة حسب نظام تسعير كل فئة.
export type Zone = { id: number; name: string; color: string; priceTag: string; seats: Seat[]; mode: string; pricing: string; max: number; minGuests?: number; perRow?: number; weight?: number; view?: string; includes?: string[]; price: number; area?: string; sections?: { area: string; count: number }[]; key?: string; part?: string; all?: Seat[] };
export type Side = "top" | "bottom" | "left" | "right";
export type PlanLayout = { stage: Side; entrance: Side };
export type PlanLabels = {
  stage: string; free: string; chosen: string; taken: string; limit: string; tableWord: string; tableReserved: string; sofa: string; chairs: string;
  allZones: string; hintWhole: string; hintBoth: string; hintRows: string; left: string; pickAll: string; clear: string; zoneFull: string;
  people: string; included: string; available: string; minGuests: string; priceWord: string; minSpendNote: string;
  perPersonPrice: string; chairsCount: string; tableTotal: string; tablePrice: string; minSpendLabel: string; selectTable: string; unselectTable: string; selectAllChairs: string; close: string;
  areaLeft: string; areaCenter: string; areaRight: string; loungeWord: string; entrance: string; tapChairs: string; modeLounge: string; modeTables: string; modeRows: string; yourPick: string; completeMin: string;
};
const rowName = (n: number): string => { let s = ""; for (let i = n; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
export const unitWord = (mode: string, l: { tableWord: string; loungeWord: string }) => (mode === "lounge" ? l.loungeWord : l.tableWord);
export const isWhole = (z: Pick<Zone, "mode" | "pricing">) => z.mode !== "rows" && z.pricing !== "person";

export function VenuePlan({ zones, picked, onSet, stageKind, stageLabel, labels, brands = [], fmt, layout, dir = "rtl", initialFocus = null, focus: focusProp, onFocus, hideFilter = false }: {
  initialFocus?: number | null; focus?: number | null; onFocus?: (id: number | null) => void; hideFilter?: boolean;
  layout?: PlanLayout; dir?: "rtl" | "ltr"; fmt: (n: number) => string; brands?: string[]; zones: Zone[]; picked: Record<number, number[]>; onSet: (zoneId: number, ids: number[], on: boolean) => void; stageKind?: string; stageLabel?: string; labels: PlanLabels;
}) {
  const [own, setOwn] = useState<number | null>(initialFocus);
  const focus = onFocus ? focusProp ?? null : own, setFocus = onFocus ?? setOwn;
  return (
    <div className="overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(120%_70%_at_50%_0%,rgba(29,108,255,.16),transparent_60%),#0a0c0b]">
      {/* مفتاح الفئات: كل الفئات في خريطة واحدة */}
      <div className={`flex flex-wrap items-stretch gap-2 border-b border-white/10 bg-black/30 p-3 sm:p-4 ${hideFilter ? "lg:hidden" : ""}`}>
        <button type="button" onClick={() => setFocus(null)} aria-pressed={focus === null} className={`rounded-full border px-4 py-2 text-xs font-black ${focus === null ? "border-white bg-white text-ink" : "border-white/20 text-white/70 hover:border-white/50"}`}>{labels.allZones}</button>
        {zones.map((z) => {
          const n = picked[z.id]?.length ?? 0, left = z.seats.filter((s) => !s.taken && !s.blocked).length;
          return (
            <button key={z.id} type="button" onClick={() => setFocus(focus === z.id ? null : z.id)} aria-pressed={focus === z.id}
              className={`flex items-center gap-2.5 rounded-full border px-4 py-2 text-start text-xs transition ${focus === z.id ? "bg-white/10" : "hover:bg-white/5"}`} style={{ borderColor: focus === z.id ? z.color : "rgba(255,255,255,.2)" }}>
              <i className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: z.color }} />
              <span className="font-black">{z.name}</span>
              <span className="font-bold text-white/60">{z.priceTag}</span>
              <span className="text-[10px] font-bold text-white/40">{left} {labels.left}</span>
              {n > 0 && <span className="rounded-full px-2 py-0.5 text-[10px] font-black text-ink" style={{ background: z.color }}>{n}</span>}
            </button>
          );
        })}
      </div>

      <div className="p-3 sm:p-6">
        {brands.length > 0 && <div className="mb-4 flex flex-wrap items-center justify-center gap-2">{brands.map((u) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={u} src={u} alt="" className="h-8 max-w-[5.5rem] rounded-lg bg-white/95 object-contain p-1" />)}</div>}
        <Floor zones={expandZones(zones, labels)} picked={picked} onSet={onSet} focus={focus} labels={labels} fmt={fmt} stageKind={stageKind ?? "stage"} stageLabel={stageLabel || labels.stage} layout={layout ?? { stage: "top", entrance: "bottom" }} dir={dir} />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-5 border-t border-white/10 bg-black/30 p-3 text-[11px] font-bold text-white/60">
        <span className="flex items-center gap-1.5"><i className="h-3.5 w-3.5 rounded-full border-2 border-white/60" />{labels.free}</span>
        <span className="flex items-center gap-1.5"><i className="h-3.5 w-3.5 rounded-full bg-white ring-2 ring-white/40" />{labels.chosen}</span>
        <span className="flex items-center gap-1.5"><i className="grid h-3.5 w-3.5 place-items-center rounded-full bg-white/10 text-[8px] text-white/40">×</i>{labels.taken}</span>
      </div>
    </div>
  );
}

function ZoneView({ z, picked, dim, onSet, labels, fmt }: { z: Zone; picked: number[]; dim: boolean; onSet: (ids: number[], on: boolean) => void; labels: PlanLabels; fmt: (n: number) => string }) {
  const [info, setInfo] = useState<number | null>(null);
  const unit = unitWord(z.mode, labels);
  const whole = isWhole(z), tabled = z.mode !== "rows", lounge = z.mode === "lounge";
  const tables = new Map<number, Seat[]>();
  for (const s of z.seats) if (!s.blocked) tables.set(s.row, [...(tables.get(s.row) ?? []), s]);
  const allRows = new Map<number, Seat[]>();
  for (const s of z.all ?? z.seats) if (!s.blocked) allRows.set(s.row, [...(allRows.get(s.row) ?? []), s]);
  const selTables = [...allRows.values()].filter((l) => l.some((s) => picked.includes(s.id))).length;
  const hereIds = new Set(z.seats.map((s) => s.id)), mineHere = picked.filter((i) => hereIds.has(i));
  const full = whole ? selTables >= z.max : picked.length >= z.max;
  const free = (l: Seat[]) => l.filter((s) => !s.taken);
  const rowsMap = new Map<number, Seat[]>();
  for (const s of z.seats) rowsMap.set(s.row, [...(rowsMap.get(s.row) ?? []), s]);
  // كثافة العرض: كل ما عدد التربيزات في الصف زاد، الكراسي والخطوط بتصغر عشان كله يتناسق في نفس الإطار
  const perRow = Math.max(0, Math.min(10, Math.floor(z.perRow ?? 0))), dense = perRow >= 5 ? 2 : perRow === 4 ? 1 : 0;
  const hint = whole ? labels.hintWhole : tabled ? "" : labels.hintRows;
  const minG = z.pricing === "person" && !whole ? z.minGuests ?? 0 : 0;

  // كرسي: في فئات الطاولة الكاملة الضغط على أي كرسي = حجز الطاولة كلها
  const chair = (s: Seat, list: Seat[], i: number, sofa = false) => {
    const sel = picked.includes(s.id), tableOn = list.every((x) => picked.includes(x.id));
    const blockedByTable = whole && list.some((x) => x.taken);
    const off = s.taken || blockedByTable || (!whole && !sel && full);
    const click = () => (whole ? setInfo(list[0].row) : onSet([s.id], !sel));
    const on = whole ? tableOn : sel;
    return (
      <button key={s.id} type="button" disabled={off} onClick={click} aria-pressed={on} aria-label={`${s.label}${s.taken ? ` (${labels.taken})` : ""}`} title={s.label}
        className={`${sofa ? (dense ? "h-4 min-w-0 flex-1 rounded-md" : "h-6 min-w-0 flex-1 rounded-lg") : dense === 2 ? "h-3 w-3 shrink-0 rounded-full" : dense === 1 ? "h-4 w-4 shrink-0 rounded-full" : "h-5 w-5 shrink-0 rounded-full"} border-2 ${dense ? "text-[7px]" : "text-[9px]"} font-black transition hover:scale-110 disabled:cursor-not-allowed disabled:hover:scale-100 ${s.taken ? "border-transparent bg-white/10 text-white/25" : on ? "border-white text-ink shadow-[0_0_0_3px_rgba(255,255,255,.25)]" : "text-white/80"}`}
        style={s.taken ? undefined : on ? { background: z.color } : { borderColor: z.color, background: `${z.color}26`, opacity: blockedByTable ? 0.35 : 1 }}>{dense === 2 ? "" : s.taken ? "×" : i + 1}</button>
    );
  };
  const around = (n: number, i: number) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2, r = 46; return { left: `${50 + r * Math.cos(a)}%`, top: `${50 + r * Math.sin(a)}%` }; };

  return (
    <section className={`min-w-0 overflow-hidden rounded-2xl border bg-white/[0.02] transition ${dim ? "opacity-30" : ""}`} style={{ borderColor: `${z.color}66` }}>
      <header className="min-w-0 space-y-1.5 rounded-t-2xl px-3 py-3 sm:px-4" style={{ background: `${z.color}22` }}>
        <h3 className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-display text-base font-black"><i className="h-3 w-3 shrink-0 rounded-full" style={{ background: z.color }} /><span className="min-w-0 break-words">{z.name}</span>{z.part ? <span className="rounded bg-lemon px-1.5 py-0.5 text-[10px] font-black text-ink">{z.part}</span> : null}<span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-white/60">{z.mode === "lounge" ? labels.modeLounge : z.mode === "rows" ? labels.modeRows : labels.modeTables}</span></h3>
        <p className="break-words text-sm font-bold leading-snug text-white/75">{z.priceTag}</p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold leading-snug text-white/55">
          {hint && <span className="min-w-0 break-words">{hint}</span>}
          {mineHere.length > 0 && <button type="button" onClick={() => onSet(mineHere, false)} className="rounded-full border border-white/25 px-2.5 py-0.5 text-white hover:border-pink hover:text-pink">{labels.clear} ({mineHere.length})</button>}
          {full && <span className="text-lemon">{labels.limit} {z.max}</span>}
        </p>
      </header>

      <div className="p-3 sm:p-5">
        {!tabled ? (
          <div className="overflow-x-auto pb-1" dir="ltr">
            <div className="mx-auto w-max min-w-full space-y-1.5">
              {[...rowsMap.entries()].map(([r, list]) => (
                <div key={r} className="flex items-center justify-center gap-1.5">
                  <span className="w-6 shrink-0 text-center text-[10px] font-black text-white/40">{rowName(r)}</span>
                  {list.map((s, i) => s.blocked ? <span key={s.id} className="h-7 w-7 shrink-0" aria-hidden /> : chair(s, [s], i))}
                  <span className="w-6 shrink-0 text-center text-[10px] font-black text-white/40">{rowName(r)}</span>
                </div>
              ))}
            </div>
          </div>
        ) : z.view === "list" ? (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(3.4rem,1fr))] gap-2">
            {[...tables.entries()].map(([n, list]) => {
              const anyTaken = list.some((s) => s.taken), allTaken = list.every((s) => s.taken), off = allTaken || (whole && anyTaken);
              const mine = list.filter((s) => picked.includes(s.id)).length, on = whole ? mine === list.length : mine > 0;
              const short = minG > 0 && mine > 0 && mine < minG;
              return (
                <button key={n} type="button" disabled={off} onClick={() => setInfo(n)} aria-pressed={on} aria-label={`${unit} ${n}${off ? ` (${labels.taken})` : ""}`}
                  className={`relative grid h-12 place-items-center rounded-xl border-2 text-base font-black transition hover:scale-105 disabled:cursor-not-allowed disabled:hover:scale-100 ${off ? "border-transparent bg-white/10 text-white/25 line-through" : on ? "text-ink" : "text-white"}`}
                  style={off ? undefined : short ? { background: z.color, borderColor: "#F59E0B" } : on ? { background: z.color, borderColor: z.color } : { borderColor: `${z.color}88`, background: `${z.color}14` }}>
                  {n}{!whole && mine > 0 && <span className={`absolute -end-1.5 -top-1.5 rounded-full px-1 text-[9px] ${short ? "bg-amber-500 text-ink" : "bg-white text-ink"}`}>{mine}/{list.length}</span>}
                </button>
              );
            })}
          </div>
        ) : (
          <div className={perRow ? "grid gap-1.5 sm:gap-2" : "grid grid-cols-[repeat(auto-fill,minmax(5.75rem,1fr))] gap-2"} style={perRow ? { gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))` } : undefined}>
            {[...tables.entries()].map(([n, list]) => {
              const anyTaken = list.some((s) => s.taken), allTaken = list.every((s) => s.taken);
              const tableOn = list.every((s) => picked.includes(s.id)), mine = list.filter((s) => picked.includes(s.id)).length;
              const fl = free(list);
              // كليك على الطاولة نفسها: لو الفئة بالطاولة كلها → الطاولة، غير كده → كل الكراسي الفاضية (لو في حدود الحد الأقصى)
              const tableOff = allTaken || (whole && anyTaken);
              const clickTable = () => { if (!allTaken && !(whole && anyTaken)) setInfo(n); };
              const tableSel = whole ? tableOn : fl.length > 0 && fl.every((s) => picked.includes(s.id));
              const half = Math.ceil(list.length / 2);
              return (
                <div key={n} className={`rounded-xl border ${dense ? "p-1" : "p-2"} transition ${tableSel ? "bg-white/10" : "border-white/10"} ${whole && anyTaken ? "opacity-50" : ""}`} style={tableSel ? { borderColor: z.color } : undefined}>
                  {lounge ? (
                    <div className="space-y-2">
                      <div className="flex gap-1">{list.slice(0, half).map((s, i) => chair(s, list, i, true))}</div>
                      <button type="button" disabled={tableOff} onClick={clickTable} className={`grid ${dense ? "h-6 text-[9px]" : "h-9 text-[11px]"} w-full place-items-center rounded-lg border-2 font-black disabled:cursor-not-allowed`} style={tableSel ? { background: z.color, borderColor: z.color, color: "#0D0F0E" } : { borderColor: `${z.color}88`, background: `${z.color}14` }}>{unit} {n}</button>
                      <div className="flex flex-wrap justify-center gap-1.5">{list.slice(half).map((s, i) => chair(s, list, half + i))}</div>
                    </div>
                  ) : (
                    <div className={`relative mx-auto aspect-square w-full ${perRow && perRow <= 3 ? "max-w-[9rem]" : "max-w-[6.5rem]"}`}>
                      <button type="button" disabled={tableOff} onClick={clickTable} className={`absolute inset-[26%] grid place-items-center rounded-full border-2 text-center ${dense ? "text-[7px]" : "text-[10px]"} font-black leading-tight shadow-inner disabled:cursor-not-allowed`} style={tableSel ? { background: z.color, borderColor: z.color, color: "#0D0F0E" } : { borderColor: `${z.color}88`, background: `${z.color}14` }}>
                        {dense === 2 ? <b className="text-[9px]">{n}</b> : <span>{unit}<br /><b className={dense ? "text-[10px]" : "text-sm"}>{n}</b></span>}
                      </button>
                      {list.map((s, i) => <span key={s.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={around(list.length, i)}>{chair(s, list, i)}</span>)}
                    </div>
                  )}
                  <p className={`mt-1 text-center ${dense ? "text-[8px]" : "text-[10px]"} font-bold text-white/50`}>
                    {allTaken || (whole && anyTaken) ? labels.tableReserved : `${fl.length}/${list.length}`}
                    {mine > 0 && <span className="ms-1 text-lemon">✓{mine}</span>}
                  </p>
                </div>
              );
            })}
          </div>
        )}
        {tabled && info !== null && tables.get(info) && <TableModal z={z} n={info} list={tables.get(info)!} picked={picked} onSet={onSet} onClose={() => setInfo(null)} labels={labels} fmt={fmt} whole={whole} full={full} />}
      </div>
    </section>
  );
}

// نافذة تنبيه بتفاصيل الطاولة: عدد الكراسي، سعر الفرد، الحد الأدنى… وزرار الحجز
function TableModal({ z, n, list, picked, onSet, onClose, labels, fmt, whole, full }: { z: Zone; n: number; list: Seat[]; picked: number[]; onSet: (ids: number[], on: boolean) => void; onClose: () => void; labels: PlanLabels; fmt: (n: number) => string; whole: boolean; full: boolean }) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && onClose(); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const fl = list.filter((s) => !s.taken), on = list.filter((s) => picked.includes(s.id));
  const tableOn = list.every((s) => picked.includes(s.id)), allFree = fl.length > 0 && fl.every((s) => picked.includes(s.id));
  const row = (k: string, v: string, hi = false) => <div className="flex items-center justify-between gap-4 border-b border-white/10 py-2 text-sm last:border-0"><span className="text-white/55">{k}</span><b className={hi ? "text-lemon" : ""}>{v}</b></div>;
  const minG = z.pricing === "person" && !whole ? z.minGuests ?? 0 : 0, shortBy = minG > 0 && on.length > 0 ? Math.max(0, minG - on.length) : 0;
  const canAddAll = fl.filter((s) => !picked.includes(s.id)).length + picked.length <= z.max;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={`${unitWord(z.mode, labels)} ${n}`} onClick={(e) => e.stopPropagation()} className="pop w-full max-w-md rounded-3xl border bg-[#0d0f0e] p-6 shadow-2xl" style={{ borderColor: z.color }}>
        <div className="flex items-start justify-between gap-3">
          <div><p className="text-xs font-black uppercase tracking-widest" style={{ color: z.color }}>{z.name}</p><h4 className="font-display text-2xl font-black">{unitWord(z.mode, labels)} {n}</h4></div>
          <button type="button" onClick={onClose} aria-label={labels.close} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-lg font-black hover:bg-white/20">×</button>
        </div>
        <div className="mt-4 rounded-2xl bg-white/[0.04] px-4 py-1">
          {row(labels.chairsCount, String(list.length))}
          {row(labels.available, `${fl.length} / ${list.length}`)}
          {z.pricing === "person" && <>{row(labels.perPersonPrice, fmt(z.price))}{row(labels.tableTotal, fmt(z.price * list.length), true)}</>}
          {z.pricing === "table" && row(labels.tablePrice, fmt(z.price), true)}
          {z.pricing === "minimum" && row(labels.minSpendLabel, fmt(z.price), true)}
          {(z.minGuests ?? 0) > 0 && row(labels.minGuests, `${z.minGuests} ${labels.people}`, true)}
        </div>
        {(z.includes?.length ?? 0) > 0 && <div className="mt-3 rounded-xl border border-lemon/30 bg-lemon/5 p-3"><p className="text-[11px] font-black uppercase tracking-widest text-lemon">{labels.included}</p><p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold">{z.includes!.map((i) => <span key={i}>{i}</span>)}</p></div>}
        {z.pricing === "minimum" && <p className="mt-3 rounded-xl bg-lemon/10 p-3 text-xs font-bold text-lemon">{labels.minSpendNote}</p>}
        {shortBy > 0 && <p className="mt-3 rounded-xl border border-amber-500/60 bg-amber-500/15 p-3 text-sm font-black text-amber-400" role="alert">{labels.completeMin.replace("{n}", String(shortBy)).replace("{min}", String(minG))}</p>}
        {!whole && <div className="mt-4"><p className="mb-2 text-xs font-bold text-white/50">{labels.tapChairs}</p>
          <div className="flex flex-wrap gap-2">{list.map((s, i) => { const sel = picked.includes(s.id), off = s.taken || (!sel && full); return (
            <button key={s.id} type="button" disabled={off} onClick={() => onSet([s.id], !sel)} aria-pressed={sel} className="grid h-9 w-9 place-items-center rounded-full border-2 text-xs font-black transition disabled:cursor-not-allowed" style={s.taken ? { borderColor: "transparent", background: "rgba(255,255,255,.1)", color: "rgba(255,255,255,.25)" } : sel ? { background: z.color, borderColor: "#fff", color: "#0D0F0E" } : { borderColor: z.color, background: `${z.color}26` }}>{s.taken ? "×" : i + 1}</button>); })}</div></div>}
        <div className="mt-5 flex flex-wrap gap-2">
          {whole
            ? <button type="button" onClick={() => { onSet(list.map((s) => s.id), !tableOn); onClose(); }} disabled={!tableOn && full} className="flex-1 rounded-full py-3 font-black text-ink disabled:opacity-40" style={{ background: tableOn ? "#fff" : z.color }}>{tableOn ? labels.unselectTable : labels.selectTable}</button>
            : <button type="button" onClick={() => onSet(fl.map((s) => s.id), !allFree)} disabled={!allFree && !canAddAll} className="flex-1 rounded-full py-3 font-black text-ink disabled:opacity-40" style={{ background: allFree ? "#fff" : z.color }}>{allFree ? labels.unselectTable : labels.selectAllChairs}</button>}
          <button type="button" onClick={onClose} className="rounded-full border border-white/25 px-6 py-3 font-bold hover:border-white">{on.length > 0 && !whole ? `${labels.close} ✓${on.length}` : labels.close}</button>
        </div>
      </div>
    </div>
  );
}

// بيبني labels الخريطة من قاموس نصوص الحجز (book)
export const planLabels = (t: Record<string, string>): PlanLabels => ({
  stage: t.stage, free: t.seatFree, chosen: t.seatChosen, taken: t.seatTaken, limit: t.seatLimit, tableWord: t.tableWord, tableReserved: t.tableReserved, sofa: t.sofa, chairs: t.chairs,
  allZones: t.allZones, hintWhole: t.hintWhole, hintBoth: t.hintBoth, hintRows: t.hintRows, left: t.left, pickAll: t.pickAll, clear: t.clear, zoneFull: t.zoneFull,
  people: t.people, included: t.included, available: t.available, minGuests: t.minGuests, priceWord: t.priceWord, minSpendNote: t.minHint,
  perPersonPrice: t.perPersonPrice, chairsCount: t.chairsCount, tableTotal: t.tableTotal, tablePrice: t.tablePrice, minSpendLabel: t.minSpendLabel, selectTable: t.selectTable, unselectTable: t.unselectTable, selectAllChairs: t.selectAllChairs, close: t.close,
  areaLeft: t.areaLeft, areaCenter: t.areaCenter, areaRight: t.areaRight, loungeWord: t.loungeWord, entrance: t.entrance, tapChairs: t.tapChairs, modeLounge: t.modeLounge, modeTables: t.modeTables, modeRows: t.modeRows, yourPick: t.yourPick, completeMin: t.completeMin,
});

const ARROW: Record<Side, string> = { bottom: "⇧", top: "⇩", left: "⇨", right: "⇦" };
// بيجمّع الفئات في صفوف: «كامل العرض» صف لوحده، و(شمال/وسط/يمين) بيتحطوا جنب بعض في نفس الصف
function groupRows(zones: Zone[]): Zone[][] {
  const rows: Zone[][] = []; let cur: Zone[] = [];
  const flush = () => { if (cur.length) rows.push(cur); cur = []; };
  for (const z of zones) {
    const a = z.area ?? "full";
    if (a === "full") { flush(); rows.push([z]); continue; }
    if (cur.some((c) => c.area === a)) flush();
    cur.push(z);
  }
  flush(); return rows;
}
const COL: Record<string, number> = { left: 1, center: 2, right: 3 };

function Floor({ zones, picked, onSet, focus, labels, fmt, stageKind, stageLabel, layout, dir }: { zones: Zone[]; picked: Record<number, number[]>; onSet: (zoneId: number, ids: number[], on: boolean) => void; focus: number | null; labels: PlanLabels; fmt: (n: number) => string; stageKind: string; stageLabel: string; layout: PlanLayout; dir: "rtl" | "ltr" }) {
  const zone = (z: Zone) => <ZoneView key={z.key ?? z.id} z={z} picked={picked[z.id] ?? []} dim={focus !== null && focus !== z.id} onSet={(ids, on) => onSet(z.id, ids, on)} labels={labels} fmt={fmt} />;
  const horizontal = (side: Side) => {
    const out: React.ReactNode[] = [];
    if (layout.stage === side && stageKind !== "none") out.push(<StageBar key="st" kind={stageKind} label={stageLabel} />);
    if (layout.entrance === side) out.push(<div key="en" className="my-3 flex items-center justify-center gap-3 text-[10px] font-black uppercase tracking-[0.35em] text-white/45"><i className="h-px flex-1 bg-white/15" /><span className="rounded-full border border-dashed border-lemon/50 px-4 py-1.5 text-lemon">{ARROW[side]} {labels.entrance}</span><i className="h-px flex-1 bg-white/15" /></div>);
    return out;
  };
  const vertical = (side: Side) => {
    const out: React.ReactNode[] = [];
    if (layout.stage === side && stageKind !== "none") out.push(<div key="st" dir={dir} className="grid w-9 shrink-0 md:w-14 place-items-center rounded-2xl border-2 border-white/70 bg-gradient-to-b from-white/35 to-white/10 px-1 py-4 text-[13px] font-black uppercase tracking-[0.3em] text-white shadow-[0_0_30px_rgba(255,255,255,.25)] [writing-mode:vertical-rl]">{stageLabel}</div>);
    if (layout.entrance === side) out.push(<div key="en" dir={dir} className="grid w-8 shrink-0 md:w-11 place-items-center rounded-2xl border border-dashed border-lemon/50 px-1 py-4 text-[11px] font-black uppercase text-lemon [writing-mode:vertical-rl]">{ARROW[side]} {labels.entrance}</div>);
    return out;
  };
  if (zones.length > 0 && zones.every((z) => z.view === "list")) return <div className="space-y-5" dir={dir}>{zones.map(zone)}</div>;
  return (
    <div className="flex items-stretch gap-3" dir="ltr">
      {vertical("left")}
      <div className="min-w-0 flex-1" dir={dir}>
        {horizontal("top")}
        <div className="space-y-5">
          {groupRows(zones).map((row) => {
            if (row.length === 1 && (row[0].area ?? "full") === "full") return zone(row[0]);
            const sorted = [...row].sort((x, y) => COL[x.area ?? "left"] - COL[y.area ?? "left"]);
            if (sorted.length === 1) { const z = sorted[0], j = z.area === "right" ? "md:justify-end" : z.area === "center" ? "md:justify-center" : "md:justify-start"; return <div key={z.key ?? z.id} dir="ltr" className={`flex ${j}`}><div dir={dir} className="w-full md:w-1/2">{zone(z)}</div></div>; }
            return <div key={sorted.map((z) => z.key ?? z.id).join("-")} dir="ltr" style={{ "--cols": sorted.map((z) => `minmax(0,${Math.max(1, z.weight ?? 1)}fr)`).join(" ") } as React.CSSProperties} className="grid items-start gap-4 md:[grid-template-columns:var(--cols)]">{sorted.map((z) => <div key={z.key ?? z.id} dir={dir} className="min-w-0">{zone(z)}</div>)}</div>;
          })}
        </div>
        {horizontal("bottom")}
      </div>
      {vertical("right")}
    </div>
  );
}

// مقاعد تجريبية للمعاينة (مصغّرة)
export function sampleSeats(rows: number, cols: number, mode: string): Seat[] {
  const R = Math.min(rows, 20), C = Math.min(cols, mode === "rows" ? 16 : 8), out: Seat[] = [];
  for (let r = 1; r <= R; r++) for (let c = 1; c <= C; c++) out.push({ id: r * 1000 + c, label: mode === "rows" ? `${String.fromCharCode(64 + r)}${c}` : `T${r}-${c}`, row: r, col: c, taken: false, blocked: false });
  return out;
}

// قسّم الفئة لأقسام (شمال/وسط/يمين): كل قسم ياخد عدد من التربيزات/الصفوف، وآخر قسم ياخد الباقي
export function expandZones(zones: Zone[], labels: Pick<PlanLabels, "areaLeft" | "areaCenter" | "areaRight">): Zone[] {
  const word: Record<string, string> = { left: labels.areaLeft, center: labels.areaCenter, right: labels.areaRight };
  return zones.flatMap((z) => {
    const secs = z.sections;
    if (!secs || secs.length < 2 || z.view === "list") return [z];
    const rowsAll = [...new Set(z.seats.map((s) => s.row))].sort((a, b) => a - b);
    let at = 0;
    return secs.map((sec, i) => {
      const take = i === secs.length - 1 ? rowsAll.length - at : Math.min(sec.count, rowsAll.length - at);
      const mine = new Set(rowsAll.slice(at, at + Math.max(0, take))); at += Math.max(0, take);
      return { ...z, key: `${z.id}-${i}`, area: sec.area, part: word[sec.area] ?? "", all: z.seats, seats: z.seats.filter((s) => mine.has(s.row)) };
    }).filter((x) => x.seats.length > 0);
  });
}
