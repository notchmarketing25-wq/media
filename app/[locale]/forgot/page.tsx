import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { str } from "@/lib/strings";
import { cfg, captchaKey, mailOn } from "@/lib/cfg";
import { ForgotForm } from "@/components/CustomerForms";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const c = await cfg();
  if (!mailOn(c)) redirect(`/${l}/login`);
  const t = str(l).acc;
  return (
    <section className="mx-auto max-w-md py-16">
      <h1 className="mb-2 font-display text-3xl font-black">{t.forgot}</h1>
      <p className="mb-6 text-white/60">{t.forgotHint}</p>
      <ForgotForm locale={l} t={t as unknown as Record<string, string>} errors={t.errors} captcha={captchaKey(c)} />
    </section>
  );
}
