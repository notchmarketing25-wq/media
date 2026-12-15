"use client";
import type { Seat } from "@/lib/seats";

const rowName = (n: number): string => { let s = ""; for (let i = n; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
export function StageBar({ kind, label }: { kind: string; label: string }) {
  if (kind === "none") return null;
  return (
    <div className="mb-5 text-center">
      {kind === "screen" ? <div className="mx-auto h-1.5 w-4/5 rounded-full bg-white/70 shadow-[0_8px_24px_rgba(255,255,255,.35)]" />
        : kind === "pitch" ? <div className="mx-auto grid h-12 w-4/5 place-items-center rounded-xl border-2 border-dashed border-turq/60 bg-turq/10"><span className="text-[11px] font-black uppercase tracking-[0.4em] text-turq">{label}</span></div>
        : kind === "runway" ? <div className="mx-auto h-3 w-1/3 rounded-full bg-gradient-to-r from-pink via-lemon to-turq" />
        : <div className="mx-auto h-2 w-3/4 rounded-b-[50%] bg-white/30" />}
      {kind !== "pitch" && <p className="mt-2 text-[10px] font-black uppercase tracking-[0.4em] text-white/50">{label}</p>}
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
