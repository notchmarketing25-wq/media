import type { Locale } from "@/lib/i18n";

type Brand = { company: string; logo: string };
// شريط براندات كبير: لوجوهات على أطباق بيضاء واضحة، وبيتحرك (marquee) لو العدد كبير
export function BrandWall({ brands, l, title, size = "lg", className = "" }: { brands: Brand[]; l: Locale; title?: string; size?: "md" | "lg"; className?: string }) {
  if (!brands.length) return null;
  const h = size === "lg" ? "h-20 w-44 sm:h-24 sm:w-52" : "h-14 w-32 sm:h-16 sm:w-36";
  const tile = (b: Brand, k: string) => (
    <li key={k} className={`${h} grid shrink-0 place-items-center rounded-2xl bg-white/95 p-3 shadow-lg shadow-black/30 ring-1 ring-white/20 transition hover:-translate-y-1 hover:ring-lemon`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={b.logo} alt={b.company} title={b.company} loading="lazy" className="max-h-full max-w-full object-contain" />
    </li>
  );
  const moving = brands.length > 5;
  return (
    <section className={`relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-transparent py-8 ${className}`} aria-label={title}>
      {title && <p className="mb-6 text-center text-xs font-black uppercase tracking-[0.35em] text-lemon">{title}</p>}
      {moving ? (
        <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]" dir="ltr">
          <ul className="brand-marquee flex w-max gap-4 px-2">{[...brands, ...brands].map((b, i) => tile(b, `${b.logo}-${i}`))}</ul>
        </div>
      ) : (
        <ul className="flex flex-wrap items-center justify-center gap-4 px-4" dir={l === "ar" ? "rtl" : "ltr"}>{brands.map((b) => tile(b, b.logo))}</ul>
      )}
    </section>
  );
}
