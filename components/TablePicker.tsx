"use client";
import type { Seat } from "@/lib/seats";
import { StageBar } from "./SeatPicker";

type L = { stage: string; free: string; chosen: string; taken: string; limit: string; tableWord: string; tableReserved: string; sofa: string; chairs: string };
// خريطة طاولات: الكراسي حوالين الطاولة (أو كنب + كراسي في اللاونج). pricing=person → كرسي كرسي، غير كده → الطاولة كلها
export function TablePicker({ seats, color, picked, max, lounge, wholeTable, kind, labels, onSet }: {
  seats: Seat[]; color: string; picked: number[]; max: number; lounge: boolean; wholeTable: boolean; kind?: string; labels: L; onSet: (ids: number[], on: boolean) => void;
}) {
  const tables = new Map<number, Seat[]>();
  for (const s of seats) if (!s.blocked) tables.set(s.row, [...(tables.get(s.row) ?? []), s]);
  const selTables = new Set([...tables.entries()].filter(([, l]) => l.some((s) => picked.includes(s.id))).map(([r]) => r));
  const full = wholeTable ? selTables.size >= max : picked.length >= max;
  return (
    <div className="rounded-xl border border-white/10 bg-black/30 p-3 sm:p-5">
      <StageBar kind={kind ?? "stage"} label={labels.stage} />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {[...tables.entries()].map(([n, list]) => {
          const anyTaken = list.some((s) => s.taken), allTaken = list.every((s) => s.taken);
          const mine = list.filter((s) => picked.includes(s.id));
          const tableOn = list.every((s) => picked.includes(s.id));
          const disabled = wholeTable ? anyTaken || (!tableOn && full) : allTaken;
          const clickTable = () => { if (wholeTable && !disabled) onSet(list.map((s) => s.id), !tableOn); };
          const half = Math.ceil(list.length / 2);
          const chair = (s: Seat, sofa: boolean, i: number) => {
            const sel = picked.includes(s.id), off = s.taken || (!wholeTable && !sel && full);
            return (
              <button key={s.id} type="button" disabled={wholeTable ? disabled : off} onClick={() => (wholeTable ? clickTable() : onSet([s.id], !sel))} aria-pressed={sel} aria-label={`${s.label}${s.taken ? ` (${labels.taken})` : ""}`} title={s.label}
                className={`${sofa ? "h-7 min-w-0 flex-1 rounded-lg" : "h-6 w-6 shrink-0 rounded-full"} border text-[9px] font-black transition ${s.taken ? "border-transparent bg-white/10 text-white/25" : sel ? "border-white text-ink" : "border-white/35 text-white/50 hover:border-white"} disabled:cursor-not-allowed`}
                style={sel ? { background: color } : undefined}>{s.taken ? "×" : i + 1}</button>
            );
          };
          const around = (n2: number, i: number) => {
            const a = (i / n2) * 2 * Math.PI - Math.PI / 2, r = 46;
            return { left: `${50 + r * Math.cos(a)}%`, top: `${50 + r * Math.sin(a)}%` };
          };
          return (
            <div key={n} className={`rounded-2xl border p-3 transition ${tableOn ? "border-white/60 bg-white/10" : "border-white/10"} ${disabled && wholeTable ? "opacity-50" : ""}`}>
              {lounge ? (
                <div className="space-y-2">
                  <div className="flex gap-1">{list.slice(0, half).map((s, i) => chair(s, true, i))}</div>
                  <button type="button" disabled={!wholeTable || disabled} onClick={clickTable} className="grid h-12 w-full place-items-center rounded-xl border border-white/20 bg-white/5 text-xs font-black disabled:cursor-default" style={tableOn ? { background: color, color: "#0D0F0E" } : undefined}>{labels.tableWord} {n}</button>
                  <div className="flex flex-wrap justify-center gap-1.5">{list.slice(half).map((s, i) => chair(s, false, half + i))}</div>
                  <p className="text-center text-[10px] font-bold text-white/40">{labels.sofa} {half} · {labels.chairs} {list.length - half}</p>
                </div>
              ) : (
                <div className="relative mx-auto aspect-square w-full max-w-[9.5rem]">
                  <button type="button" disabled={!wholeTable || disabled} onClick={clickTable} className="absolute inset-[22%] grid place-items-center rounded-full border border-white/20 bg-white/5 text-center text-xs font-black leading-tight disabled:cursor-default" style={tableOn ? { background: color, color: "#0D0F0E" } : undefined}>
                    <span>{labels.tableWord}<br /><b className="text-base">{n}</b></span>
                  </button>
                  {list.map((s, i) => <span key={s.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={around(list.length, i)}>{chair(s, false, i)}</span>)}
                </div>
              )}
              <p className="mt-2 text-center text-[11px] font-bold text-white/50">{allTaken || (wholeTable && anyTaken) ? labels.tableReserved : `${list.filter((s) => !s.taken).length}/${list.length}`}{mine.length > 0 && <span className="ms-1 text-lemon">✓{mine.length}</span>}</p>
            </div>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[11px] font-bold text-white/60">
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full border border-white/35" />{labels.free}</span>
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full" style={{ background: color }} />{labels.chosen}</span>
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-full bg-white/10" />{labels.taken}</span>
        {full && <span className="text-lemon">{labels.limit} {max}</span>}
      </div>
    </div>
  );
}
