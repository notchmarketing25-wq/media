import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { str } from "@/lib/strings";
import { getPackages } from "@/lib/content";
import { Icon } from "@/components/Icon";
import { Reveal } from "@/components/Reveal";
import { benefitParts } from "@/lib/content";

export default async function PackagePage({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ billing?: string }> }) {
  const { locale: l, id } = await params;
  if (!isLocale(l)) notFound();
  const p = (await getPackages()).find((z) => z.id === Number(id));
  if (!p) notFound();
  const x = str(l).sp, yearly = (await searchParams).billing === "yearly";
  const saving = Math.max(0, p.priceMonthly * 12 - p.priceYearly);
  const items = p.benefits[l].map(benefitParts);
  const n = (v: number) => Number(v).toLocaleString("en-US");
  const cur = l === "ar" ? "ج.م" : "EGP";
  const opt = (on: boolean) => `rounded-2xl border-2 p-5 transition ${on ? "border-turq bg-turq/10" : "border-white/10 hover:border-white/30"}`;
  return (
    <article className="mx-auto max-w-4xl py-10">
      <Link href={`/${l}/sponsors`} className="inline-flex items-center gap-1 text-sm font-bold text-turq"><Icon n={l === "ar" ? "arrow" : "chevronL"} className="h-4 w-4" />{x.back}</Link>
      <div className="mt-5 overflow-hidden rounded-3xl bg-gradient-to-br from-turq via-turq/70 to-pink p-8 text-ink md:p-12">
        <p className="text-sm font-bold opacity-80">{x.forYear}</p>
        <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-black/20 px-4 py-1.5 text-sm font-black text-white"><Icon n="crown" className="h-4 w-4" />{p.name[l]}</span>
        <h1 className="mt-4 font-display text-4xl font-black md:text-6xl">{p.name[l]}</h1>
      </div>
      <h2 className="mb-3 mt-10 text-sm font-black uppercase tracking-widest text-turq">{x.monthly.replace("/", "").trim() ? (l === "ar" ? "السعر" : "Price") : ""}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href={`/${l}/sponsors/${p.id}`} className={opt(!yearly)} scroll={false}><p className="text-sm font-bold text-white/60">{x.monthlySub}</p><p className="mt-1 text-3xl font-black">{n(p.priceMonthly)} <span className="text-base text-white/50">{cur}</span></p></Link>
        <Link href={`/${l}/sponsors/${p.id}?billing=yearly`} className={opt(yearly)} scroll={false}><p className="text-sm font-bold text-white/60">{x.yearlySub}</p><p className="mt-1 text-3xl font-black">{n(p.priceYearly)} <span className="text-base text-white/50">{cur}</span></p>{saving > 0 && <p className="mt-1 text-sm font-black text-emerald-400">{x.save} {n(saving)} {cur}</p>}</Link>
      </div>
      <h2 className="mb-4 mt-10 text-sm font-black uppercase tracking-widest text-turq">{x.includes}</h2>
      <ul className="grid gap-3 sm:grid-cols-2">{items.map(([t], i) => <li key={i} className="flex items-center gap-3 font-bold"><Icon n="check-circle" className="h-5 w-5 shrink-0 text-turq" />{t}</li>)}</ul>
      {p.features.length > 0 ? (
        <>
          <h2 className="mb-4 mt-12 text-sm font-black uppercase tracking-widest text-turq">{x.perks}</h2>
          <div className="space-y-5">
            {p.features.map((f, i) => (
              <Reveal key={i} className="grid items-center gap-6 overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.05] to-transparent p-6 md:grid-cols-2 md:p-8">
                <div className={f.image ? "" : "md:col-span-2"}>
                  <p className="text-xs font-black text-white/40">{String(i + 1).padStart(2, "0")}</p>
                  <h3 className="mt-1 font-display text-2xl font-black text-turq md:text-3xl">{f.title[l]}</h3>
                  {f.duration[l] && <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-turq/15 px-4 py-1.5 text-sm font-bold text-turq"><Icon n="clock" className="h-4 w-4" />{f.duration[l]}</span>}
                  {f.desc[l] && <p className="mt-4 whitespace-pre-line text-lg leading-relaxed text-white/75">{f.desc[l]}</p>}
                </div>
                {f.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={f.image} alt={f.title[l]} className="w-full rounded-2xl bg-white object-contain shadow-xl" />}
              </Reveal>
            ))}
          </div>
        </>
      ) : items.some(([, d]) => d) && (
        <>
          <h2 className="mb-4 mt-10 text-sm font-black uppercase tracking-widest text-turq">{x.perks}</h2>
          <div className="space-y-3">{items.filter(([, d]) => d).map(([t, d], i) => (
            <div key={i} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"><p className="text-xs font-black text-white/40">{String(i + 1).padStart(2, "0")}</p><h3 className="mt-1 font-display text-xl font-black text-turq">{t}</h3><p className="mt-2 text-white/70">{d}</p></div>
          ))}</div>
        </>
      )}
      <Link href={`/${l}/sponsors?package=${p.id}&billing=${yearly ? "yearly" : "monthly"}#request`} className="mt-10 inline-flex items-center gap-2 rounded-full bg-pink px-10 py-3.5 text-lg font-black"><Icon n="send" className="h-5 w-5" />{x.subscribe}</Link>
    </article>
  );
}
