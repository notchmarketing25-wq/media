import { cfg, captchaKey } from "@/lib/cfg";
import { notFound } from "next/navigation";
import { isLocale, t } from "@/lib/i18n";
import { bg } from "@/components/ui";
import { LeadForm } from "@/components/LeadForm";
import { getSettings } from "@/lib/content";

export default async function Advertise({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const a = t(l).advertise;
  const wa = (await getSettings()).whatsapp;
  return (
    <section className="py-12">
      <h1 className="font-display text-4xl font-black md:text-5xl">{a.title}</h1>
      <p className="mt-3 max-w-xl text-white/70">{a.sub}</p>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {a.plans.map((p) => (
          <div key={p.name} className={`${bg[p.color as keyof typeof bg]} rounded-2xl p-8`}>
            <h3 className="font-display text-2xl font-black">{p.name}</h3>
            <p className="mt-2 font-medium opacity-80">{p.desc}</p>
          </div>
        ))}
      </div>
      {wa && <a href={`https://wa.me/${wa}?text=${encodeURIComponent(a.msg)}`} className="mt-10 inline-block rounded-full bg-pink px-7 py-3 font-black">{a.cta}</a>}
      <LeadForm f={a.form} captcha={captchaKey(await cfg())} />
    </section>
  );
}
