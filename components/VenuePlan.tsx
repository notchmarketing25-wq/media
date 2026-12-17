"use client";
import { useState } from "react";
import type { Seat } from "@/lib/seats";
import { StageBar } from "./SeatPicker";

// خريطة واحدة للمكان كله: كل الفئات (VIP / Regular / لاونج …) في نفس الـ plan بألوانها،
// والعميل يختار طاولة كاملة أو كراسي منفصلة حسب نظام تسعير كل فئة.
export type Zone = { id: number; name: string; color: string; priceTag: string; seats: Seat[]; mode: string; pricing: string; max: number; minGuests?: number };
export type PlanLabels = {
  stage: string; free: string; chosen: string; taken: string; limit: string; tableWord: string; tableReserved: string; sofa: string; chairs: string;
  allZones: string; hintWhole: string; hintBoth: string; hintRows: string; left: string; pickAll: string; clear: string; zoneFull: string;
  people: string; available: string; minGuests: string; priceWord: string; minSpendNote: string;
};
const rowName = (n: number): string => { let s = ""; for (let i = n; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
export const isWhole = (z: Pick<Zone, "mode" | "pricing">) => z.mode !== "rows" && z.pricing !== "person";

export function VenuePlan({ zones, picked, onSet, stageKind, stageLabel, labels, brands = [] }: {
  brands?: string[]; zones: Zone[]; picked: Record<number, number[]>; onSet: (zoneId: number, ids: number[], on: boolean) => void; stageKind?: string; stageLabel?: string; labels: PlanLabels;
}) {
  const [focus, setFocus] = useState<number | null>(null);
  return (
    <div className="overflow-hidden rounded-3xl border border-white/10 bg-[radial-gradient(120%_70%_at_50%_0%,rgba(29,108,255,.16),transparent_60%),#0a0c0b]">
      {/* مفتاح الفئات: كل الفئات في خريطة واحدة */}
      <div className="flex flex-wrap items-stretch gap-2 border-b border-white/10 bg-black/30 p-3 sm:p-4">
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
        <StageBar kind={stageKind ?? "stage"} label={stageLabel || labels.stage} />
        <div className="space-y-5">
          {zones.map((z) => (
            <ZoneView key={z.id} z={z} picked={picked[z.id] ?? []} dim={focus !== null && focus !== z.id} onSet={(ids, on) => onSet(z.id, ids, on)} labels={labels} />
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-5 border-t border-white/10 bg-black/30 p-3 text-[11px] font-bold text-white/60">
        <span className="flex items-center gap-1.5"><i className="h-3.5 w-3.5 rounded-full border-2 border-white/60" />{labels.free}</span>
        <span className="flex items-center gap-1.5"><i className="h-3.5 w-3.5 rounded-full bg-white ring-2 ring-white/40" />{labels.chosen}</span>
        <span className="flex items-center gap-1.5"><i className="grid h-3.5 w-3.5 place-items-center rounded-full bg-white/10 text-[8px] text-white/40">×</i>{labels.taken}</span>
      </div>
    </div>
  );
}

function ZoneView({ z, picked, dim, onSet, labels }: { z: Zone; picked: number[]; dim: boolean; onSet: (ids: number[], on: boolean) => void; labels: PlanLabels }) {
  const [info, setInfo] = useState<number | null>(null);
  const whole = isWhole(z), tabled = z.mode !== "rows", lounge = z.mode === "lounge";
  const tables = new Map<number, Seat[]>();
  for (const s of z.seats) if (!s.blocked) tables.set(s.row, [...(tables.get(s.row) ?? []), s]);
  const selTables = [...tables.values()].filter((l) => l.some((s) => picked.includes(s.id))).length;
  const full = whole ? selTables >= z.max : picked.length >= z.max;
  const free = (l: Seat[]) => l.filter((s) => !s.taken);
  const rowsMap = new Map<number, Seat[]>();
  for (const s of z.seats) rowsMap.set(s.row, [...(rowsMap.get(s.row) ?? []), s]);
  const hint = whole ? labels.hintWhole : tabled ? labels.hintBoth : labels.hintRows;

  // كرسي: في فئات الطاولة الكاملة الضغط على أي كرسي = حجز الطاولة كلها
  const chair = (s: Seat, list: Seat[], i: number, sofa = false) => {
    const sel = picked.includes(s.id), tableOn = list.every((x) => picked.includes(x.id));
    const blockedByTable = whole && list.some((x) => x.taken);
    const off = s.taken || blockedByTable || (whole ? !tableOn && full : !sel && full);
    const click = () => (whole && setInfo(list[0].row), whole ? onSet(list.map((x) => x.id), !tableOn) : onSet([s.id], !sel));
    const on = whole ? tableOn : sel;
    return (
      <button key={s.id} type="button" disabled={off} onClick={click} aria-pressed={on} aria-label={`${s.label}${s.taken ? ` (${labels.taken})` : ""}`} title={s.label}
        className={`${sofa ? "h-6 min-w-0 flex-1 rounded-lg" : "h-5 w-5 shrink-0 rounded-full"} border-2 text-[9px] font-black transition hover:scale-110 disabled:cursor-not-allowed disabled:hover:scale-100 ${s.taken ? "border-transparent bg-white/10 text-white/25" : on ? "border-white text-ink shadow-[0_0_0_3px_rgba(255,255,255,.25)]" : "text-white/80"}`}
        style={s.taken ? undefined : on ? { background: z.color } : { borderColor: z.color, background: `${z.color}26`, opacity: blockedByTable ? 0.35 : 1 }}>{s.taken ? "×" : i + 1}</button>
    );
  };
  const around = (n: number, i: number) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2, r = 46; return { left: `${50 + r * Math.cos(a)}%`, top: `${50 + r * Math.sin(a)}%` }; };

  return (
    <section className={`rounded-2xl border bg-white/[0.02] transition ${dim ? "opacity-30" : ""}`} style={{ borderColor: `${z.color}66` }}>
      <header className="flex flex-wrap items-center justify-between gap-2 rounded-t-2xl px-4 py-2.5" style={{ background: `${z.color}22` }}>
        <h3 className="flex items-center gap-2 font-display text-base font-black"><i className="h-3 w-3 rounded-full" style={{ background: z.color }} />{z.name} <span className="text-sm font-bold text-white/60">· {z.priceTag}</span></h3>
        <p className="flex items-center gap-3 text-[11px] font-bold text-white/60">
          {hint}
          {picked.length > 0 && <button type="button" onClick={() => onSet(picked, false)} className="rounded-full border border-white/25 px-2.5 py-0.5 text-white hover:border-pink hover:text-pink">{labels.clear} ({picked.length})</button>}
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
        ) : (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {[...tables.entries()].map(([n, list]) => {
              const anyTaken = list.some((s) => s.taken), allTaken = list.every((s) => s.taken);
              const tableOn = list.every((s) => picked.includes(s.id)), mine = list.filter((s) => picked.includes(s.id)).length;
              const fl = free(list);
              // كليك على الطاولة نفسها: لو الفئة بالطاولة كلها → الطاولة، غير كده → كل الكراسي الفاضية (لو في حدود الحد الأقصى)
              const tableOff = allTaken || (whole ? anyTaken || (!tableOn && full) : fl.length === 0 || (!tableOn && picked.length + fl.filter((s) => !picked.includes(s.id)).length > z.max));
              const clickTable = () => { setInfo(n); if (tableOff) return; if (whole) onSet(list.map((s) => s.id), !tableOn); else onSet(fl.map((s) => s.id), !fl.every((s) => picked.includes(s.id))); };
              const tableSel = whole ? tableOn : fl.length > 0 && fl.every((s) => picked.includes(s.id));
              const half = Math.ceil(list.length / 2);
              return (
                <div key={n} className={`rounded-xl border p-2 transition ${tableSel ? "bg-white/10" : "border-white/10"} ${whole && anyTaken ? "opacity-50" : ""}`} style={tableSel ? { borderColor: z.color } : undefined}>
                  {lounge ? (
                    <div className="space-y-2">
                      <div className="flex gap-1">{list.slice(0, half).map((s, i) => chair(s, list, i, true))}</div>
                      <button type="button" disabled={tableOff} onClick={clickTable} className="grid h-9 w-full place-items-center rounded-lg border-2 text-[11px] font-black disabled:cursor-not-allowed" style={tableSel ? { background: z.color, borderColor: z.color, color: "#0D0F0E" } : { borderColor: `${z.color}88`, background: `${z.color}14` }}>{labels.tableWord} {n}</button>
                      <div className="flex flex-wrap justify-center gap-1.5">{list.slice(half).map((s, i) => chair(s, list, half + i))}</div>
                    </div>
                  ) : (
                    <div className="relative mx-auto aspect-square w-full max-w-[6.5rem]">
                      <button type="button" disabled={tableOff} onClick={clickTable} className="absolute inset-[26%] grid place-items-center rounded-full border-2 text-center text-[10px] font-black leading-tight shadow-inner disabled:cursor-not-allowed" style={tableSel ? { background: z.color, borderColor: z.color, color: "#0D0F0E" } : { borderColor: `${z.color}88`, background: `${z.color}14` }}>
                        <span>{labels.tableWord}<br /><b className="text-sm">{n}</b></span>
                      </button>
                      {list.map((s, i) => <span key={s.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={around(list.length, i)}>{chair(s, list, i)}</span>)}
                    </div>
                  )}
                  <p className="mt-1 text-center text-[10px] font-bold text-white/50">
                    {allTaken || (whole && anyTaken) ? labels.tableReserved : `${fl.length}/${list.length}`}
                    {mine > 0 && <span className="ms-1 text-lemon">✓{mine}</span>}
                  </p>
                </div>
              );
            })}
          </div>
        )}
        {tabled && info !== null && tables.get(info) && (() => {
          const list = tables.get(info)!, fl = list.filter((s) => !s.taken);
          return (
            <div className="pop mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border bg-black/40 p-3 text-sm" style={{ borderColor: z.color }}>
              <p className="font-black" style={{ color: z.color }}>{labels.tableWord} {info}</p>
              <p><span className="text-white/50">{labels.people}:</span> <b>{list.length}</b></p>
              <p><span className="text-white/50">{labels.available}:</span> <b>{fl.length}</b></p>
              {(z.minGuests ?? 0) > 0 && <p className="text-lemon"><span className="opacity-70">{labels.minGuests}:</span> <b>{z.minGuests}</b></p>}
              <p><span className="text-white/50">{labels.priceWord}:</span> <b>{z.priceTag}</b></p>
              {z.pricing === "minimum" && <p className="basis-full text-xs font-bold text-lemon">{labels.minSpendNote}</p>}
              <button type="button" onClick={() => setInfo(null)} className="ms-auto rounded-full border border-white/25 px-3 py-0.5 text-xs font-bold hover:border-white">×</button>
            </div>
          );
        })()}
      </div>
    </section>
  );
}
