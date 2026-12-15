import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { str } from "@/lib/strings";
import { getPackages } from "@/lib/content";
import { money } from "@/lib/pay";
import { SponsorForm } from "@/components/SponsorForm";

const tone = ["bg-white/10", "bg-turq text-ink", "bg-lemon text-ink", "bg-pink"];

export default async function Sponsors({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const x = str(l).sp;
  const pk = await getPackages();
  return (
    <section className="py-12">
      <h1 className="font-display text-4xl font-black md:text-5xl">{x.title}</h1>
      <p className="mt-3 max-w-xl text-white/70">{x.sub}</p>
      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        {pk.map((p, i) => (
          <div key={p.id} className="flex flex-col rounded-2xl border border-white/10 bg-white/[0.03]">
            <div className={`${tone[i % tone.length]} rounded-t-2xl p-5`}><h2 className="font-display text-2xl font-black">{p.name[l]}</h2></div>
            <div className="flex flex-1 flex-col p-5">
              <p className="text-2xl font-black">{money(p.priceMonthly, l)} <span className="text-sm font-bold text-white/50">{x.monthly}</span></p>
              <p className="text-sm text-white/50">{money(p.priceYearly, l)} {x.yearly}</p>
              <ul className="my-5 flex-1 list-disc space-y-1.5 ps-5 text-sm text-white/80">{p.benefits[l].map((b) => <li key={b}>{b}</li>)}</ul>
              <a href="#request" className="rounded-full border border-white/25 py-2 text-center text-sm font-black hover:border-lemon">{x.request}</a>
            </div>
          </div>
        ))}
      </div>
      {pk.length > 0 && <div className="mt-12"><SponsorForm packages={pk.map((p) => ({ id: p.id, name: p.name[l] }))} f={x.form} /></div>}
    </section>
  );
}
