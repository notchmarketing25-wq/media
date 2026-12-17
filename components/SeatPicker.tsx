"use client";
import type { Seat } from "@/lib/seats";

const rowName = (n: number): string => { let s = ""; for (let i = n; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
export function StageBar({ kind, label }: { kind: string; label: string }) {
  if (kind === "none") return null;
  const word = <span className="text-sm font-black uppercase tracking-[0.5em] md:text-base">{label}</span>;
  return (
    <div className="mb-6 text-center">
      {kind === "screen" ? <div className="mx-auto grid h-14 w-[85%] place-items-center rounded-t-[2rem] border-2 border-white/80 bg-gradient-to-b from-white/35 to-white/5 text-white shadow-[0_10px_40px_rgba(255,255,255,.35)] md:h-16">{word}</div>
        : kind === "pitch" ? <div className="mx-auto grid h-16 w-[85%] place-items-center rounded-2xl border-2 border-dashed border-turq bg-turq/15 text-turq md:h-20">{word}</div>
        : kind === "runway" ? <div className="mx-auto grid h-12 w-1/2 place-items-center rounded-full bg-gradient-to-r from-pink via-lemon to-turq text-ink shadow-[0_8px_30px_rgba(34,208,122,.4)]">{word}</div>
        : <div className="mx-auto grid h-14 w-[85%] place-items-center border-x-2 border-b-4 border-white/80 bg-gradient-to-b from-white/30 to-white/10 text-white shadow-[0_12px_40px_rgba(255,255,255,.3)] [clip-path:polygon(4%_0,96%_0,100%_100%,0_100%)] md:h-[4.5rem]">{word}</div>}
    </div>
  );
}
export function SeatPicker({ seats, color, picked, max, onToggle, labels, kind = "stage" }: {
  kind?: string; seats: Seat[]; color: string; picked: number[]; max: number; onToggle: (id: number) => void; labels: { stage: string; free: string; chosen: string; taken: string; limit: string };
}) {
  const rows = new Map<number, Seat[]>();
  for (const s of seats) rows.set(s.row, [...(rows.get(s.row) ?? []), s]);
  const full = picked.length >= max;
  return (
    <div className="rounded-xl border border-white/10 bg-black/30 p-3 sm:p-5">
      <div className="overflow-x-auto pb-2" dir="ltr">
        <div className="mx-auto w-max min-w-full">
          <StageBar kind={kind} label={labels.stage} />
          <div className="space-y-1.5">
            {[...rows.entries()].map(([r, list]) => (
              <div key={r} className="flex items-center justify-center gap-1.5">
                <span className="w-6 shrink-0 text-center text-[10px] font-black text-white/40">{rowName(r)}</span>
                {list.map((s) => {
                  if (s.blocked) return <span key={s.id} className="h-8 w-8 shrink-0" aria-hidden />;
                  const sel = picked.includes(s.id), off = s.taken || s.blocked;
                  return (
                    <button key={s.id} type="button" disabled={off || (!sel && full)} onClick={() => onToggle(s.id)} aria-pressed={sel} aria-label={`${s.label}${off ? ` (${labels.taken})` : ""}`} title={s.label}
                      className={`h-8 w-8 shrink-0 rounded-t-lg rounded-b-sm text-[10px] font-black transition hover:scale-110 ${off ? "cursor-not-allowed bg-white/10 text-white/20" : sel ? "text-ink ring-2 ring-white" : "border border-white/30 text-white/60 hover:border-white disabled:opacity-30"}`}
                      style={sel ? { background: color } : undefined}>{off ? "×" : sel ? s.col : ""}</button>
                  );
                })}
                <span className="w-6 shrink-0 text-center text-[10px] font-black text-white/40">{rowName(r)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-[11px] font-bold text-white/60">
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm border border-white/30" />{labels.free}</span>
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm" style={{ background: color }} />{labels.chosen}</span>
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm bg-white/10" />{labels.taken}</span>
        {full && <span className="text-lemon">{labels.limit} {max}</span>}
      </div>
    </div>
  );
}
