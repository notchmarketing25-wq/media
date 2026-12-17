import { notFound } from "next/navigation";
import { isLocale, t } from "@/lib/i18n";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/Icon";
import { Reveal } from "@/components/Reveal";

export default async function About({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const a = t(l).about;
  return (
    <section className="py-12">
      <div className="flex flex-col items-center gap-10 md:flex-row">
        <Reveal className="flex-1">
          <h1 className="font-display text-4xl font-black md:text-5xl">{a.title}</h1>
          {a.body.map((p) => <p key={p} className="mt-5 max-w-xl text-lg leading-relaxed text-white/75">{p}</p>)}
        </Reveal>
        <Reveal delay={150}><div className="float rounded-3xl bg-lemon p-10"><Logo className="h-20" text="#0D0F0E" /></div></Reveal>
      </div>
      <div className="mt-14 grid gap-4 md:grid-cols-3">
        {a.pillars.map(([ic, title, text], i) => (
          <Reveal key={ic} delay={i * 120}>
            <div className="h-full rounded-3xl border border-white/10 bg-white/[0.03] p-6 transition hover:-translate-y-1 hover:border-white/25">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-turq"><Icon n={ic} className="h-6 w-6" /></span>
              <h2 className="mt-4 font-display text-xl font-black">{title}</h2><p className="mt-2 text-white/65">{text}</p>
            </div>
          </Reveal>
        ))}
      </div>
      <Reveal className="mt-8">
        <div className="flex flex-col items-center gap-5 rounded-3xl border border-white/10 bg-gradient-to-br from-pink/20 to-turq/10 p-8 text-center sm:flex-row sm:text-start">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/notch.png" alt="NOTCH Services" className="h-14 w-auto" />
          <div><h2 className="font-display text-xl font-black">{a.servicesTitle}</h2><p className="mt-1 text-white/70">{a.services}</p></div>
        </div>
      </Reveal>
    </section>
  );
}
