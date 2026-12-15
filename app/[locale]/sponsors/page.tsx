import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { str } from "@/lib/strings";
import { getPackages } from "@/lib/content";
import { money } from "@/lib/pay";
import { cfg, captchaKey } from "@/lib/cfg";
import { SponsorForm } from "@/components/SponsorForm";
import { Reveal } from "@/components/Reveal";
import { Icon } from "@/components/Icon";
import { benefitParts } from "@/lib/content";

const tone = ["from-white/10 to-white/5", "from-turq/60 to-turq/20", "from-lemon/60 to-lemon/20", "from-pink/70 to-pink/20"];

export default async function Sponsors({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ package?: string; billing?: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const sp = await searchParams, x = str(l).sp;
  const pk = await getPackages();
  return (
    <section className="py-12">
      <h1 className="font-display text-4xl font-black md:text-5xl">{x.title}</h1>
      <p className="mt-3 max-w-xl text-white/70">{x.sub}</p>
      <div className="mt-12 grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-4">
        {pk.map((p, i) => (
          <Reveal key={p.id} delay={i * 100} className="flex"><div className={`relative flex w-full flex-col rounded-3xl border bg-gradient-to-b ${tone[i % tone.length]} p-px ${p.popular ? "border-lemon shadow-[0_0_40px_-10px] shadow-lemon/40 lg:-mt-3 lg:mb-3" : "border-white/10"}`}>
            {p.popular && <span className="absolute -top-3 start-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-lemon px-4 py-1 text-xs font-black text-ink rtl:translate-x-1/2">{x.popular}</span>}
            <div className="flex flex-1 flex-col rounded-[calc(1.5rem-1px)] bg-ink/90 p-6">
              <span className="inline-flex items-center gap-2 self-start rounded-full bg-white/10 px-3 py-1 text-sm font-black"><Icon n="crown" className="h-4 w-4 text-lemon" />{p.name[l]}</span>
              <p className="mt-5 text-4xl font-black">{Number(p.priceMonthly).toLocaleString("en-US")}</p><p className="whitespace-nowrap text-sm font-bold text-white/50">{l === "ar" ? "ج.م" : "EGP"} {x.monthly}</p>
              <p className="text-sm text-white/50">{money(p.priceYearly, l)} {x.yearly}</p>
              <ul className="my-5 flex-1 space-y-3">
                {p.benefits[l].map((b) => { const [t, d] = benefitParts(b); return (
                  <li key={b} className="flex items-start gap-3 text-sm"><Icon n="check-circle" className="mt-0.5 h-5 w-5 shrink-0 text-turq" /><span><b>{t}</b>{d && <span className="block text-xs text-white/50">{d}</span>}</span></li>
                ); })}
              </ul>
              <Link href={`/${l}/sponsors/${p.id}`} className="mb-2 flex items-center justify-center gap-2 rounded-full border border-white/20 py-2.5 text-sm font-black hover:border-lemon"><Icon n="file" className="h-4 w-4" />{x.details}</Link>
              <Link href={`/${l}/sponsors?package=${p.id}#request`} className="rounded-full bg-pink py-2.5 text-center text-sm font-black text-white shadow-lg shadow-pink/20 transition hover:-translate-y-0.5">{x.subscribe}</Link>
            </div>
          </div></Reveal>
        ))}
      </div>
      <p className="mt-10 text-center text-white/60">{x.custom} <a href="#request" className="font-black text-turq">{x.customLink}</a></p>
      {pk.length > 0 && <div className="mt-10"><SponsorForm packages={pk.map((p) => ({ id: p.id, name: p.name[l] }))} f={x.form} preselect={Number(sp.package) || undefined} billing={sp.billing} captcha={captchaKey(await cfg())} /></div>}
    </section>
  );
}
