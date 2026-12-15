"use client";
import { useActionState, useMemo, useState } from "react";
import { createOrderAction } from "@/app/book-actions";
import { AuthModal, type AuthProps } from "./AuthModal";
import { SeatPicker } from "./SeatPicker";
import type { Seat } from "@/lib/seats";

export type TierView = { id: number; name: string; desc: string | null; price: number; left: number | null; max: number; color: string; seats?: Seat[] };
type Labels = Record<string, string>;
const fmt = (n: number, l: string) => (l === "ar" ? `${n.toLocaleString("en-US")} ج.م` : `EGP ${n.toLocaleString("en-US")}`);
const field = "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 outline-none focus:border-lemon";

export type Me = { name: string; email: string; phone: string; balance: number; points: number } | null;
export function BookingForm({ slug, locale, tiers, methods, fee, t, errors, me, acc, auth }: {
  slug: string; locale: string; tiers: TierView[]; methods: { key: string; label: string }[]; fee: number; t: Labels; errors: Labels; me: Me; acc: Labels; auth: AuthProps;
}) {
  const [authOpen, setAuthOpen] = useState(false);
  const [usePts, setUsePts] = useState(false);
  const [method, setMethod] = useState(methods[0]?.key ?? "");
  const [qty, setQty] = useState<Record<number, number>>({});
  const [seatPick, setSeatPick] = useState<Record<number, number[]>>({});
  const nq = (x: TierView) => (x.seats ? (seatPick[x.id]?.length ?? 0) : (qty[x.id] ?? 0));
  const toggleSeat = (x: TierView, id: number) => setSeatPick((p) => { const cur = p[x.id] ?? []; return { ...p, [x.id]: cur.includes(id) ? cur.filter((v) => v !== id) : cur.length < x.max ? [...cur, id] : cur }; });
  const [st, action, pending] = useActionState(createOrderAction.bind(null, slug, locale), null);
  const sel = useMemo(() => tiers.filter((x) => nq(x) > 0), [tiers, qty, seatPick]); // eslint-disable-line react-hooks/exhaustive-deps
  const count = sel.reduce((n, x) => n + nq(x), 0);
  const subtotal = sel.reduce((n, x) => n + x.price * nq(x), 0);
  const feeTotal = fee * count;
  const pts = me && usePts ? Math.min(me.points, Math.floor(subtotal * 0.5)) : 0;
  const grand = subtotal + feeTotal - pts;
  const allMethods = me ? [...methods, { key: "balance", label: `${acc.payBalance} (${fmt(me.balance, locale)})` }] : methods;
  const cap = (x: TierView) => Math.min(x.max, x.left ?? x.max);
  const set = (x: TierView, d: number) => setQty((q) => ({ ...q, [x.id]: Math.max(0, Math.min(cap(x), (q[x.id] ?? 0) + d)) }));

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="items" value={JSON.stringify(sel.map((x) => ({ tierId: x.id, qty: nq(x), ...(x.seats ? { seatIds: seatPick[x.id] } : {}) })))} />
      <div className="grid gap-4 md:grid-cols-2">
        {tiers.map((x) => {
          const out = x.left === 0;
          return (
            <div key={x.id} className={`rounded-2xl border border-white/10 bg-white/[0.03] p-5 ${out ? "opacity-50" : ""} ${x.seats ? "md:col-span-2" : ""}`} style={{ borderTop: `4px solid ${x.color}` }}>
              <div className="flex items-start justify-between gap-3">
                <div><h3 className="font-display text-lg font-black">{x.name}</h3>{x.desc && <p className="mt-1 text-sm text-white/60">{x.desc}</p>}</div>
                <p className="shrink-0 font-black">{x.price === 0 ? t.free : fmt(x.price, locale)}</p>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="text-xs font-bold text-white/50">{out ? t.soldOut : x.left !== null && x.left <= 10 ? `${x.left} ${t.left}` : ""}</span>
                {!out && !x.seats && (
                  <div className="flex items-center gap-3">
                    <button type="button" onClick={() => set(x, -1)} className="h-9 w-9 rounded-full border border-white/25 text-xl font-black">−</button>
                    <span className="w-6 text-center font-black">{qty[x.id] ?? 0}</span>
                    <button type="button" onClick={() => set(x, 1)} className="h-9 w-9 rounded-full bg-lemon text-xl font-black text-ink">+</button>
                  </div>
                )}
              </div>
              {x.seats && !out && <SeatPicker seats={x.seats} color={x.color} picked={seatPick[x.id] ?? []} max={x.max} onToggle={(id) => toggleSeat(x, id)} labels={{ stage: t.stage, free: t.seatFree, chosen: t.seatChosen, taken: t.seatTaken, limit: t.seatLimit }} />}
            </div>
          );
        })}
      </div>

      {count > 0 && (
        <div className="space-y-4 rounded-2xl border border-white/10 p-5">
          <div className="space-y-1 text-sm">
            {sel.map((x) => <p key={x.id} className="flex justify-between"><span>{x.name} × {nq(x)}{x.seats ? ` (${x.seats.filter((z) => seatPick[x.id]?.includes(z.id)).map((z) => z.label).join(", ")})` : ""}</span><span>{fmt(x.price * nq(x), locale)}</span></p>)}
            {pts > 0 && <p className="flex justify-between text-turq"><span>{acc.points}</span><span>− {fmt(pts, locale)}</span></p>}
            {feeTotal > 0 && <p className="flex justify-between text-white/60"><span>{t.fee}</span><span>{fmt(feeTotal, locale)}</span></p>}
            <p className="flex justify-between border-t border-white/10 pt-2 text-lg font-black"><span>{t.total}</span><span>{grand === 0 ? t.free : fmt(grand, locale)}</span></p>
          </div>
          {!me && (
            <div className="rounded-2xl border border-lemon/40 bg-lemon/5 p-5 text-center">
              <p className="font-black">{acc.loginToBook}</p><p className="mt-1 text-sm text-white/60">{acc.loginToBookHint}</p>
              <button type="button" onClick={() => setAuthOpen(true)} className="mt-4 rounded-full bg-pink px-10 py-3 text-lg font-black">{acc.login} / {acc.register}</button>
            </div>
          )}
          {me && <><h3 className="font-black">{t.yourDetails}</h3>
          <div className="grid gap-3 md:grid-cols-3">
            <input name="name" placeholder={t.name} required defaultValue={me?.name} className={field} autoComplete="name" />
            <input name="email" type="email" placeholder={t.email} required defaultValue={me?.email} className={field} autoComplete="email" dir="ltr" />
            <input name="phone" type="tel" placeholder={t.phone} required defaultValue={me?.phone} className={field} autoComplete="tel" dir="ltr" />
          </div>
          <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          {me && me.points > 0 && subtotal > 0 && <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="use_points" checked={usePts} onChange={(e) => setUsePts(e.target.checked)} className="h-5 w-5 accent-pink" />{acc.usePoints} ({me.points})</label>}
          
          {grand > 0 && (
            <fieldset><legend className="mb-2 text-sm font-bold text-white/70">{t.payWith}</legend>
              <div className="flex flex-wrap gap-3">
                {allMethods.map((m) => (
                  <label key={m.key} className="flex cursor-pointer items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm font-bold has-[:checked]:border-lemon has-[:checked]:bg-lemon/10">
                    <input type="radio" name="method" value={m.key} checked={method === m.key} onChange={() => setMethod(m.key)} className="accent-pink" />{m.label}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {grand === 0 && <input type="hidden" name="method" value={methods[0]?.key ?? "cash"} />}
          {st?.error && <p className="pop rounded-xl bg-pink/20 p-3 text-sm font-bold text-pink">{errors[st.error] ?? errors.INVALID}</p>}
          <button disabled={pending} className="w-full rounded-full bg-pink py-3.5 text-lg font-black disabled:opacity-50 md:w-auto md:px-12">{pending ? t.working : t.reserve}</button></>}
        </div>
      )}
      {count === 0 && <p className="text-sm text-white/50">{t.pickTickets}</p>}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} locale={locale} next={`/${locale}/events/${slug}#tickets`} auth={auth} />
    </form>
  );
}
