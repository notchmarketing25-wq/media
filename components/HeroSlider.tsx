"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Slide } from "@/lib/content";

type Loc = "en" | "ar";
const tint = { pink: "from-pink/40", lemon: "from-lemon/30", turq: "from-turq/30" } as const;
const chip = { pink: "bg-pink/20 text-pink", lemon: "bg-lemon/20 text-lemon", turq: "bg-turq/20 text-turq" } as const;

export function HeroSlider({ slides, l, t }: { slides: Slide[]; l: Loc; t: Record<string, string> }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;
  const go = useCallback((d: number) => setI((v) => (v + d + n) % n), [n]);
  const touch = useRef<number | null>(null);
  useEffect(() => {
    if (paused || n < 2) return;
    const id = setInterval(() => setI((v) => (v + 1) % n), 6000);
    return () => clearInterval(id);
  }, [paused, n]);
  if (!n) return null;
  const rtl = l === "ar";
  const fmtDate = (s: Slide) => new Intl.DateTimeFormat(rtl ? "ar-EG" : "en-GB", { dateStyle: "medium", ...(s.kind === "event" ? { timeStyle: "short" } : {}) }).format(new Date(s.date));
  return (
    <section className="relative py-6 md:py-10" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { if (touch.current === null) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); }}>
      <div className="overflow-hidden rounded-3xl" dir="ltr">
        <div className="flex transition-transform duration-700 ease-out" style={{ transform: `translateX(-${i * 100}%)` }}>
          {slides.map((s, k) => (
            <div key={s.href} className="w-full shrink-0" aria-hidden={k !== i} dir={rtl ? "rtl" : "ltr"}>
              <div className={`grid gap-4 bg-gradient-to-br ${tint[s.color]} to-transparent p-3 md:grid-cols-5 md:p-4`}>
                <div className="relative min-h-[240px] overflow-hidden rounded-2xl bg-white/5 md:col-span-3 md:min-h-[400px]">
                  {s.image
                    ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={s.image} alt="" className="absolute inset-0 h-full w-full object-cover" loading={k === 0 ? "eager" : "lazy"} />
                    : <div className={`absolute inset-0 grid place-items-center ${s.color === "pink" ? "bg-pink" : s.color === "lemon" ? "bg-lemon text-ink" : "bg-turq text-ink"} font-display text-4xl font-black`}>NOTCH</div>}
                </div>
                <div className="flex flex-col justify-center rounded-2xl border border-white/10 bg-black/40 p-6 backdrop-blur md:col-span-2 md:p-8">
                  <span className={`self-start rounded-full px-3 py-1 text-xs font-black ${chip[s.color]}`}>✦ {s.kind === "event" ? t.event : t.news}{s.tag[l] ? ` · ${s.tag[l]}` : ""}</span>
                  <h2 className="mt-4 font-display text-2xl font-black leading-tight md:text-4xl">{s.title[l]}</h2>
                  <p className="mt-3 text-sm text-white/70">📅 {fmtDate(s)}</p>
                  {s.place[l] && <p className="mt-1 line-clamp-2 text-sm text-white/70">{s.kind === "event" ? "📍 " : ""}{s.place[l]}</p>}
                  {s.price && (
                    <p className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-bold">
                      {t.price}: <span className="text-lemon">{s.price.min === s.price.max ? Number(s.price.min).toLocaleString("en-US") : `${Number(s.price.min).toLocaleString("en-US")} – ${Number(s.price.max).toLocaleString("en-US")}`} {t.egp}</span>
                    </p>
                  )}
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    {s.kind === "event" && s.bookable && <Link tabIndex={k === i ? 0 : -1} href={`/${l}/${s.href}#tickets`} className="rounded-full bg-pink px-6 py-2.5 font-black">🎟️ {t.book}</Link>}
                    <Link tabIndex={k === i ? 0 : -1} href={`/${l}/${s.href}`} className="rounded-full border border-white/30 px-6 py-2.5 font-black hover:border-lemon hover:text-lemon">{s.kind === "news" ? t.read : t.details}</Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {n > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3" dir="ltr">
          <button type="button" onClick={() => go(-1)} aria-label={t.prev} className="grid h-10 w-10 place-items-center rounded-full border border-white/20 hover:border-lemon">‹</button>
          <div className="flex gap-2">
            {slides.map((s, k) => <button key={s.href} type="button" onClick={() => setI(k)} aria-label={`${k + 1}`} className={`h-2 rounded-full transition-all ${k === i ? "w-8 bg-pink" : "w-2 bg-white/30"}`} />)}
          </div>
          <button type="button" onClick={() => go(1)} aria-label={t.next} className="grid h-10 w-10 place-items-center rounded-full border border-white/20 hover:border-lemon">›</button>
        </div>
      )}
    </section>
  );
}
