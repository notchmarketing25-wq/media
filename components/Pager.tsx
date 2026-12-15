import Link from "next/link";
import { Icon } from "./Icon";

// ترقيم صفحات (25 في الصفحة). بيحافظ على باقي الـ query params ويقبل مرساة (#hash)
export function Pager({ total, page, size = 25, sp, param = "p", base, hash = "" }: { total: number; page: number; size?: number; sp: Record<string, string | undefined>; param?: string; base: string; hash?: string }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return total > 0 ? <p className="mt-3 text-xs text-white/40">{total} نتيجة</p> : null;
  const href = (n: number) => {
    const u = new URLSearchParams(Object.entries(sp).filter(([k, v]) => v && k !== param) as [string, string][]);
    if (n > 1) u.set(param, String(n));
    const qs = u.toString();
    return `${base}${qs ? "?" + qs : ""}${hash}`;
  };
  const nums: (number | "…")[] = [];
  for (let i = 1; i <= pages; i++) if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i); else if (nums[nums.length - 1] !== "…") nums.push("…");
  const cls = "grid h-9 min-w-9 place-items-center rounded-lg border border-white/15 px-2 text-sm font-bold transition hover:border-lemon";
  return (
    <nav className="mt-4 flex flex-wrap items-center justify-between gap-3" aria-label="الصفحات">
      <p className="text-xs text-white/40">{(page - 1) * size + 1}–{Math.min(total, page * size)} من {total}</p>
      <div className="flex items-center gap-1.5">
        {page > 1 ? <Link href={href(page - 1)} className={cls} aria-label="السابق"><Icon n="chevron" className="h-4 w-4" /></Link> : <span className={`${cls} opacity-30`}><Icon n="chevron" className="h-4 w-4" /></span>}
        {nums.map((n, i) => n === "…" ? <span key={i} className="px-1 text-white/30">…</span> : <Link key={i} href={href(n)} className={`${cls} ${n === page ? "!border-pink bg-pink text-white" : ""}`}>{n}</Link>)}
        {page < pages ? <Link href={href(page + 1)} className={cls} aria-label="التالي"><Icon n="chevronL" className="h-4 w-4" /></Link> : <span className={`${cls} opacity-30`}><Icon n="chevronL" className="h-4 w-4" /></span>}
      </div>
    </nav>
  );
}
