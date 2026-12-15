"use client";
import { useState, useTransition } from "react";
import { toggleSeatBlock } from "@/app/admin/actions";
import type { Seat } from "@/lib/seats";

export function SeatEditor({ tierId, seats }: { tierId: number; seats: Seat[] }) {
  const [list, setList] = useState(seats);
  const [, start] = useTransition();
  const [msg, setMsg] = useState("");
  const rows = new Map<number, Seat[]>();
  for (const s of list) rows.set(s.row, [...(rows.get(s.row) ?? []), s]);
  const click = (s: Seat) => {
    if (s.taken) { setMsg("المقعد ده محجوز — مينفعش تقفله"); return; }
    setMsg(""); setList((l) => l.map((z) => (z.id === s.id ? { ...z, blocked: !z.blocked } : z)));
    start(async () => { const ok = await toggleSeatBlock(tierId, s.id); if (!ok) setList((l) => l.map((z) => (z.id === s.id ? { ...z, blocked: s.blocked } : z))); });
  };
  const open = list.filter((s) => !s.blocked).length;
  return (
    <div>
      <p className="mb-4 text-sm text-white/60">اضغط على المقعد لقفله (يبقى ممر/مكان فاضي في الخريطة) أو فتحه. المقاعد المتاحة: <b className="text-lemon">{open}</b> من {list.length}</p>
      {msg && <p className="mb-3 text-sm font-bold text-pink">{msg}</p>}
      <div className="overflow-x-auto rounded-2xl border border-white/10 bg-black/30 p-5" dir="ltr">
        <div className="mx-auto mb-4 h-2 w-3/4 rounded-b-[50%] bg-white/30" />
        <div className="w-max min-w-full space-y-1.5">
          {[...rows.entries()].map(([r, ss]) => (
            <div key={r} className="flex justify-center gap-1.5">
              {ss.map((s) => (
                <button key={s.id} type="button" onClick={() => click(s)} title={s.label}
                  className={`h-8 w-8 rounded-t-lg rounded-b-sm text-[10px] font-black transition ${s.taken ? "bg-pink/60" : s.blocked ? "border border-dashed border-white/20 text-white/20" : "border border-white/40 text-white/70 hover:bg-white/10"}`}>{s.taken ? "×" : s.blocked ? "" : s.label}</button>
              ))}
            </div>
          ))}
        </div>
      </div>
      <p className="mt-3 flex gap-5 text-xs text-white/50"><span>▢ متاح</span><span>┅ مقفول (ممر)</span><span className="text-pink">■ محجوز</span></p>
    </div>
  );
}
