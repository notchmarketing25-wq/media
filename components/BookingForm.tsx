"use client";
import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { createOrderAction } from "@/app/book-actions";
import { AuthModal, type AuthProps } from "./AuthModal";
import { VenuePlan, isWhole, planLabels, type Zone } from "./VenuePlan";
import type { Seat } from "@/lib/seats";
import { Icon } from "./Icon";
import { PayDetailsCard } from "./PayDetailsCard";
import type { PayDetail } from "@/lib/pay";

export type TierView = { id: number; name: string; desc: string | null; price: number; left: number | null; max: number; color: string; seats?: Seat[]; stageKind?: string; stageLabel?: string | null; seatMode?: string; pricing?: string; minGuests?: number; perRow?: number; weight?: number; view?: string; includes?: string[]; area?: string; sections?: { area: string; count: number }[] };
type Labels = Record<string, string>;
const fmt = (n: number, l: string) => (l === "ar" ? `${n.toLocaleString("en-US")} ج.م` : `EGP ${n.toLocaleString("en-US")}`);
const field = "w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 outline-none focus:border-lemon";

export type Me = { name: string; email: string; phone: string; balance: number; points: number } | null;
export function BookingForm({ notice, slug, locale, tiers, methods, fee, t, errors, me, acc, auth, brands = [], layout, initialTier, event, payInfo = {}, allowBalance = true }: {
  allowBalance?: boolean;
  payInfo?: Record<string, PayDetail>;
  event?: { title: string; image: string | null; date: string; venue: string };
  initialTier?: number;
  brands?: string[]; layout?: { stage: "top" | "bottom" | "left" | "right"; entrance: "top" | "bottom" | "left" | "right" };
  notice?: string | null; slug: string; locale: string; tiers: TierView[]; methods: { key: string; label: string }[]; fee: number; t: Labels; errors: Labels; me: Me; acc: Labels; auth: AuthProps;
}) {
  const [authOpen, setAuthOpen] = useState(false);
  const [usePts, setUsePts] = useState(false);
  const [openSel, setOpenSel] = useState(false);
  const [focus, setFocus] = useState<number | null>(() => (tiers.some((z) => z.id === initialTier && z.seats && z.left !== 0) ? initialTier ?? null : null));
  const [method, setMethod] = useState(methods[0]?.key ?? "");
  const [qty, setQty] = useState<Record<number, number>>(() => { const f = tiers.find((x) => x.id === initialTier && !x.seats && x.left !== 0); return f ? { [f.id]: 1 } : {}; });
  const [seatPick, setSeatPick] = useState<Record<number, number[]>>({});
  const nq = (x: TierView) => (x.seats ? (seatPick[x.id]?.length ?? 0) : (qty[x.id] ?? 0));
  const whole = (x: TierView) => !!x.seats && isWhole({ mode: x.seatMode ?? "rows", pricing: x.pricing ?? "person" });
  const tablesOf = (x: TierView) => new Set((x.seats ?? []).filter((z) => seatPick[x.id]?.includes(z.id)).map((z) => z.row)).size;
  const units = (x: TierView) => (whole(x) ? tablesOf(x) : nq(x));
  const setSeats = (x: TierView, ids: number[], on: boolean) => setSeatPick((p) => { const cur = p[x.id] ?? []; if (!on) return { ...p, [x.id]: cur.filter((v) => !ids.includes(v)) }; const next = [...new Set([...cur, ...ids])]; return { ...p, [x.id]: whole(x) || next.length <= x.max ? next : cur }; });
  const priceTag = (x: TierView) => (x.price === 0 ? t.free : `${fmt(x.price, locale)}${x.seatMode && x.seatMode !== "rows" ? ` / ${x.pricing === "minimum" ? t.minSpend : x.pricing === "table" ? t.perTable : t.perPerson}` : ""}${x.seatMode && x.seatMode !== "rows" && x.pricing === "person" && (x.minGuests ?? 0) > 0 ? ` · ${t.minPerTable} ${x.minGuests}` : ""}`);
  // تربيزات سعر الفرد اللي اتحجز منها أقل من الحد الأدنى
  const shortTables = (x: TierView) => { if (!x.seats || !x.seatMode || x.seatMode === "rows" || x.pricing !== "person" || !(x.minGuests ?? 0)) return [] as number[]; const out: number[] = []; const by = new Map<number, { p: number; free: number }>(); for (const z of x.seats) { if (z.blocked) continue; const c = by.get(z.row) ?? { p: 0, free: 0 }; if (!z.taken) c.free++; if (seatPick[x.id]?.includes(z.id)) c.p++; by.set(z.row, c); } for (const [r, c] of by) if (c.p > 0 && c.p < Math.min(x.minGuests ?? 0, c.free)) out.push(r); return out; };
  // حفظ الاختيار محليًا: لو العميل سجّل دخول/حساب جديد وراجع الصفحة، الاختيار يرجع زي ما هو
  const storeKey = `ceen-pick-${slug}`, restored = useRef(false);
  const [nextUrl, setNextUrl] = useState(`/${locale}/events/${slug}/book`);
  useEffect(() => {
    setNextUrl(`${window.location.pathname}${window.location.search}#checkout`);
    try {
      const raw = localStorage.getItem(storeKey), d = raw ? JSON.parse(raw) : null;
      if (d && Date.now() - d.ts < 6 * 3600 * 1000) {
        const okSeat = new Map(tiers.map((x) => [x.id, new Set((x.seats ?? []).filter((z) => !z.taken && !z.blocked).map((z) => z.id))]));
        const sp: Record<number, number[]> = {};
        for (const [k, ids] of Object.entries(d.seatPick ?? {}) as [string, number[]][]) { const s = okSeat.get(Number(k)); if (s) { const v = ids.filter((i) => s.has(i)); if (v.length) sp[Number(k)] = v; } }
        const qq: Record<number, number> = {};
        for (const [k, n] of Object.entries(d.qty ?? {}) as [string, number][]) { const x = tiers.find((z) => z.id === Number(k) && !z.seats && z.left !== 0); if (x && n > 0) qq[x.id] = Math.min(Number(n), x.max, x.left ?? x.max); }
        if (Object.keys(sp).length) setSeatPick((p) => ({ ...p, ...sp }));
        if (Object.keys(qq).length) setQty((p) => ({ ...p, ...qq }));
        if (d.method && methods.some((m) => m.key === d.method)) setMethod(d.method);
      }
    } catch { /* ignore */ }
    restored.current = true;
    try { if (me && localStorage.getItem(`${storeKey}-auth`)) { localStorage.removeItem(`${storeKey}-auth`); setTimeout(() => document.getElementById("checkout")?.scrollIntoView({ behavior: "smooth", block: "start" }), 600); } } catch { /* ignore */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!restored.current) return; try { localStorage.setItem(storeKey, JSON.stringify({ seatPick, qty, method, ts: Date.now() })); } catch { /* ignore */ } }, [seatPick, qty, method, storeKey]);
  const [st, action, pending] = useActionState(createOrderAction.bind(null, slug, locale), null);
  const seated = tiers.filter((x) => x.seats && x.left !== 0);
  const flat = tiers.filter((x) => !x.seats);
  const zones: Zone[] = seated.map((x) => ({ id: x.id, name: x.name, color: x.color, priceTag: priceTag(x), seats: x.seats!, mode: x.seatMode ?? "rows", pricing: x.pricing ?? "person", max: x.max, minGuests: x.minGuests ?? 0, perRow: x.perRow ?? 0, weight: x.weight ?? 1, view: x.view ?? "map", includes: x.includes ?? [], price: x.price, area: x.area ?? "full", sections: x.sections }));
  const sel = useMemo(() => tiers.filter((x) => nq(x) > 0), [tiers, qty, seatPick]); // eslint-disable-line react-hooks/exhaustive-deps
  const count = sel.reduce((n, x) => n + nq(x), 0);
  const shortAll = sel.flatMap((x) => shortTables(x).map((r) => `${x.name} · ${r}`));
  const blocked = shortAll.length > 0;
  const subtotal = sel.reduce((n, x) => n + x.price * units(x), 0);
  const feeTotal = fee * count;
  const pts = me && usePts ? Math.min(me.points, Math.floor(subtotal * 0.5)) : 0;
  const grand = subtotal + feeTotal - pts;
  const allMethods = me && allowBalance ? [...methods, { key: "balance", label: `${acc.payBalance} (${fmt(me.balance, locale)})` }] : methods;
  const cap = (x: TierView) => Math.min(x.max, x.left ?? x.max);
  const set = (x: TierView, d: number) => setQty((q) => ({ ...q, [x.id]: Math.max(0, Math.min(cap(x), (q[x.id] ?? 0) + d)) }));

  return (
    <form action={action} onSubmit={(ev) => { if (ev.target !== ev.currentTarget) return; try { localStorage.removeItem(storeKey); } catch { /* ignore */ } restored.current = false; }} className="space-y-6">
      <input type="hidden" name="items" value={JSON.stringify(sel.map((x) => ({ tierId: x.id, qty: nq(x), ...(x.seats ? { seatIds: seatPick[x.id] } : {}) })))} />
      {!me && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lemon/40 bg-lemon/5 px-5 py-4">
          <div><p className="font-black">{acc.loginToBook}</p><p className="text-sm text-white/60">{acc.loginToBookHint}</p></div>
          <button type="button" onClick={() => { try { localStorage.setItem(`${storeKey}-auth`, "1"); } catch { /* ignore */ } setAuthOpen(true); }} className="rounded-full bg-pink px-7 py-2.5 font-black">{acc.login} / {acc.register}</button>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-[13rem_minmax(0,1fr)_20rem] lg:items-start">
      {seated.length > 0 && (
        <aside className="hidden space-y-2 lg:sticky lg:top-24 lg:block">
          <p className="rounded-xl bg-white/10 px-3 py-2 text-xs font-black">{t.filterCats}</p>
          <button type="button" onClick={() => setFocus(null)} aria-pressed={focus === null} className={`w-full rounded-xl border px-3 py-2.5 text-start text-sm font-black ${focus === null ? "border-white bg-white text-ink" : "border-white/15 hover:bg-white/5"}`}>{t.allZones}</button>
          {seated.map((x) => { const n = seatPick[x.id]?.length ?? 0; return (
            <button key={x.id} type="button" onClick={() => setFocus(focus === x.id ? null : x.id)} aria-pressed={focus === x.id} className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-start transition ${focus === x.id ? "bg-white/10" : "hover:bg-white/5"}`} style={{ borderColor: focus === x.id ? x.color : "rgba(255,255,255,.15)" }}>
              <i className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: x.color }} />
              <span className="min-w-0 flex-1"><b className="block truncate text-sm">{x.name}</b><span className="block text-[11px] font-bold leading-snug text-white/55">{priceTag(x)}</span><span className="text-[10px] font-bold text-white/35">{x.left} {t.left}</span></span>
              {n > 0 ? <span className="rounded-full px-2 py-0.5 text-[10px] font-black text-ink" style={{ background: x.color }}>{n}</span> : focus === x.id ? <span className="text-lemon">✓</span> : null}
            </button>); })}
        </aside>
      )}
      <div className="min-w-0 space-y-5">
      {seated.length > 0 && (
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 font-display text-xl font-black"><Icon n="seat" className="h-6 w-6 text-lemon" />{t.pickSeats}</h3>
          {(() => { const list = focus !== null ? seated.filter((x) => x.id === focus) : seated; const rows = list.filter((x) => (x.includes?.length ?? 0) > 0); return rows.length > 0 ? (
            <div className="space-y-2 rounded-2xl border border-lemon/30 bg-gradient-to-r from-lemon/10 to-turq/5 p-4">
              <p className="text-xs font-black uppercase tracking-widest text-lemon">{t.included}</p>
              {rows.map((x) => <p key={x.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold"><span className="flex items-center gap-2 font-black"><i className="h-2.5 w-2.5 rounded-full" style={{ background: x.color }} />{x.name}:</span>{x.includes!.map((i) => <span key={i} className="rounded-full bg-white/10 px-3 py-1 text-xs">{i}</span>)}</p>)}
            </div>) : null; })()}
          <VenuePlan focus={focus} onFocus={setFocus} hideFilter layout={layout} dir={locale === "ar" ? "rtl" : "ltr"} fmt={(n) => fmt(n, locale)} brands={brands} stageKind={seated[0].stageKind} stageLabel={seated[0].stageLabel || undefined} picked={seatPick} onSet={(id, ids, on) => { const x = seated.find((z) => z.id === id); if (x) setSeats(x, ids, on); }}
            zones={zones} labels={planLabels(t)} />
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {flat.map((x) => {
          const out = x.left === 0;
          return (
            <div key={x.id} className={`rounded-2xl border border-white/10 bg-white/[0.03] p-5 ${out ? "opacity-50" : ""} `} style={{ borderTop: `4px solid ${x.color}` }}>
              <div className="flex items-start justify-between gap-3">
                <div><h3 className="font-display text-lg font-black">{x.name}</h3>{x.desc && <p className="mt-1 text-sm text-white/60">{x.desc}</p>}</div>
                <p className="shrink-0 font-black">{priceTag(x)}</p>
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
            </div>
          );
        })}
      </div>

      </div>
      <aside className="space-y-4 rounded-3xl border border-white/10 bg-white/[0.04] p-4 lg:sticky lg:top-24">
        {event && <>
          {event.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={event.image} alt="" className="aspect-video w-full rounded-2xl object-cover" />}
          <div><h2 className="font-display text-lg font-black leading-snug">{event.title}</h2><p className="mt-1 text-sm font-bold text-white/70">{event.date}</p>{event.venue && <p className="text-xs font-bold text-white/45">{event.venue}</p>}</div>
        </>}
        <div className="rounded-2xl border border-white/15 p-3">
          <p className="font-display font-black">{t.ticketsSelected}</p>
          {count === 0 ? <p className="mt-3 text-sm text-white/45">{t.cartEmpty}</p> : (
            <ul className="mt-3 space-y-2.5">
              {sel.map((x) => (
                <li key={x.id} className="rounded-xl border-s-4 bg-white/5 p-2.5 text-sm" style={{ borderColor: x.color }}>
                  <p className="flex items-start justify-between gap-2 font-black"><span>{x.name}</span><span className="shrink-0">{fmt(x.price * units(x), locale)}</span></p>
                  {shortTables(x).length > 0 && <p className="mt-1 rounded-md bg-pink/20 px-2 py-1 text-[11px] font-black text-pink">{t.needMore} ({t.minPerTable} {x.minGuests})</p>}
                  <p className="mt-0.5 text-[11px] font-bold text-white/55">{whole(x) ? `${units(x)} ${x.seatMode === "lounge" ? t.loungeWord : t.tableWord} · ` : ""}{nq(x)} {x.seats ? t.chairs : "×"}{x.seats ? ` (${x.seats.filter((z) => seatPick[x.id]?.includes(z.id)).map((z) => z.label).join(", ")})` : ""}</p>
                  <button type="button" onClick={() => (x.seats ? setSeats(x, seatPick[x.id] ?? [], false) : setQty((q) => ({ ...q, [x.id]: 0 })))} className="mt-1 text-[11px] font-bold text-white/45 hover:text-white">{t.clear}</button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="flex items-center justify-between font-display text-xl font-black"><span>{t.total}</span><span>{count === 0 ? "—" : grand === 0 ? t.free : fmt(grand, locale)}</span></p>
        {count === 0 ? <p className="rounded-full bg-white/10 py-3 text-center text-sm font-black text-white/45">{t.pickFirst}</p>
          : blocked ? <p className="rounded-full bg-white/10 py-3 text-center text-sm font-black text-pink">{t.needMore}</p>
          : !me ? <button type="button" onClick={() => { try { localStorage.setItem(`${storeKey}-auth`, "1"); } catch { /* ignore */ } setAuthOpen(true); }} className="w-full rounded-full bg-pink py-3 text-center font-black">{acc.login} / {acc.register}</button>
          : <a href="#checkout" className="block w-full rounded-full bg-pink py-3 text-center font-black">{t.reserve} ↓</a>}
      </aside>
      </div>

      {count > 0 && (
        <div id="checkout" className="scroll-mt-28 space-y-4 rounded-2xl border border-white/10 p-5">
          <div className="space-y-1 text-sm">
            {sel.map((x) => <p key={x.id} className="flex justify-between"><span>{x.name} × {units(x)}{whole(x) ? ` ${x.seatMode === "lounge" ? t.loungeWord : t.tableWord} (${nq(x)})` : ""}{x.seats ? ` (${x.seats.filter((z) => seatPick[x.id]?.includes(z.id)).map((z) => z.label).join(", ")})` : ""}</span><span>{fmt(x.price * units(x), locale)}</span></p>)}
            {pts > 0 && <p className="flex justify-between text-turq"><span>{acc.points}</span><span>− {fmt(pts, locale)}</span></p>}
            {feeTotal > 0 && <p className="flex justify-between text-white/60"><span>{t.fee}</span><span>{fmt(feeTotal, locale)}</span></p>}
            <p className="flex justify-between border-t border-white/10 pt-2 text-lg font-black"><span>{t.total}</span><span>{grand === 0 ? t.free : fmt(grand, locale)}</span></p>
          </div>
          {!me && (
            <div className="rounded-2xl border border-lemon/40 bg-lemon/5 p-5 text-center">
              <p className="font-black">{acc.loginToBook}</p><p className="mt-1 text-sm text-white/60">{acc.loginToBookHint}</p>
              <button type="button" onClick={() => { try { localStorage.setItem(`${storeKey}-auth`, "1"); } catch { /* ignore */ } setAuthOpen(true); }} className="mt-4 rounded-full bg-pink px-10 py-3 text-lg font-black">{acc.login} / {acc.register}</button>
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
          
          {grand > 0 && allMethods.length === 0 && <p className="rounded-xl bg-pink/20 p-3 text-sm font-bold text-pink">{t.payClosed}</p>}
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
          {grand > 0 && payInfo[method] && <PayDetailsCard d={payInfo[method]} title={allMethods.find((m) => m.key === method)?.label ?? ""} labels={{ open: t.payOpen, copy: t.payCopy, copied: t.payCopied, holder: t.payHolder, account: t.payAccount }} />}
          {grand > 0 && method !== "fawaterk" && method !== "balance" && method !== "cash" && <p className="text-xs font-bold text-white/50">{t.proofLater}</p>}
          {grand === 0 && <input type="hidden" name="method" value={methods[0]?.key ?? "cash"} />}
          {notice && (
            <div className="rounded-2xl border border-lemon/40 bg-lemon/5 p-4">
              <p className="flex items-center gap-2 font-black text-lemon"><Icon n="info" className="h-5 w-5" />{t.noticeTitle}</p>
              <p className="mt-2 whitespace-pre-line text-sm text-white/80">{notice}</p>
              <label className="mt-3 flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="ack" required className="h-5 w-5 accent-pink" />{t.noticeAgree}</label>
            </div>
          )}
          {st?.error && <p className="pop rounded-xl bg-pink/20 p-3 text-sm font-bold text-pink">{errors[st.error] ?? errors.INVALID}</p>}
          <button disabled={pending || blocked || (grand > 0 && allMethods.length === 0)} className="w-full rounded-full bg-pink py-3.5 text-lg font-black disabled:opacity-50 md:w-auto md:px-12">{pending ? t.working : t.reserve}</button></>}
        </div>
      )}
      {seated.some((x) => (seatPick[x.id]?.length ?? 0) > 0) && (
        <div className="pop fixed inset-x-3 bottom-4 z-30 mx-auto max-w-3xl lg:hidden" role="region" aria-live="polite">
          <div className="overflow-hidden rounded-3xl border border-lemon/40 bg-ink/95 shadow-2xl shadow-black/60 backdrop-blur-xl">
            {openSel && (
              <div className="max-h-[45vh] space-y-2 overflow-y-auto border-b border-white/10 p-3">
                {seated.filter((x) => (seatPick[x.id]?.length ?? 0) > 0).map((x) => (
                  <div key={x.id} className="rounded-2xl border p-3" style={{ borderColor: `${x.color}88` }}>
                    <p className="flex items-center justify-between gap-2 text-sm font-black"><span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ background: x.color }} />{x.name}</span><span>{fmt(x.price * units(x), locale)}</span></p>
                    <p className="mt-1 text-xs text-white/60">{whole(x) ? `${units(x)} ${x.seatMode === "lounge" ? t.loungeWord : t.tableWord} · ` : ""}{nq(x)} {t.chairs}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1">{x.seats!.filter((z) => seatPick[x.id]?.includes(z.id)).map((z) => <span key={z.id} className="rounded-full px-2 py-0.5 text-[10px] font-black text-ink" style={{ background: x.color }}>{z.label}</span>)}
                      <button type="button" onClick={() => setSeats(x, seatPick[x.id] ?? [], false)} className="ms-auto text-[11px] font-bold text-white/50 hover:text-white">{t.clear}</button></div>
                  </div>
                ))}
              </div>
            )}
            <div className="flex items-center gap-3 p-3">
              <button type="button" onClick={() => setOpenSel((v) => !v)} aria-expanded={openSel} className="flex min-w-0 flex-1 items-center gap-3 text-start">
                <span className="relative flex h-2.5 w-2.5 shrink-0"><i className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lemon opacity-75" /><i className="relative inline-flex h-2.5 w-2.5 rounded-full bg-lemon" /></span>
                <span className="min-w-0"><b className="block truncate text-sm">{t.yourPick} · {seated.reduce((n, x) => n + nq(x), 0)} {t.chairs}</b><span className="text-xs font-bold text-white/50">{openSel ? "▾" : "▴"} {t.seatsSelected}</span></span>
              </button>
              <b className="shrink-0 text-lg text-lemon">{fmt(seated.reduce((n, x) => n + x.price * units(x), 0), locale)}</b>
              <a href="#checkout" className="shrink-0 rounded-full bg-pink px-5 py-2.5 text-sm font-black">{t.reserve} ↓</a>
            </div>
          </div>
        </div>
      )}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} locale={locale} next={nextUrl} auth={auth} />
    </form>
  );
}
