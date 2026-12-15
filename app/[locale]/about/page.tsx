import { notFound } from "next/navigation";
import { isLocale, t } from "@/lib/i18n";
import { Logo } from "@/components/Logo";

export default async function About({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const a = t(l).about;
  return (
    <section className="flex flex-col items-center gap-10 py-12 md:flex-row">
      <div className="flex-1">
        <h1 className="font-display text-4xl font-black md:text-5xl">{a.title}</h1>
        {a.body.map((p) => <p key={p} className="mt-5 max-w-xl text-lg leading-relaxed text-white/75">{p}</p>)}
      </div>
      <div className="rounded-3xl bg-lemon p-10"><Logo className="h-44" /></div>
    </section>
  );
}
