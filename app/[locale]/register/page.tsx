import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { str } from "@/lib/strings";
import { getCustomer } from "@/lib/customer";
import { AuthForm, GoogleButton } from "@/components/CustomerForms";
import { cfg, captchaKey, googleOn, mailOn } from "@/lib/cfg";

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string; verified?: string; reset?: string; err?: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const sp = await searchParams, next = sp.next ?? "", c = await cfg();
  if (await getCustomer()) redirect(`/${l}/account`);
  const t = str(l).acc;
  return (
    <section className="mx-auto max-w-md py-16">
      <h1 className="mb-6 font-display text-3xl font-black">{t.register}</h1>
      {sp.verified && <p className="mb-4 rounded-xl bg-turq p-3 font-bold text-ink">{t.msgVerified}</p>}
      {sp.reset && <p className="mb-4 rounded-xl bg-turq p-3 font-bold text-ink">{t.msgReset}</p>}
      {sp.err && <p className="mb-4 rounded-xl bg-pink/20 p-3 font-bold text-pink">{(t.errors as Record<string, string>)[sp.err] ?? t.errors.INVALID}</p>}
      {googleOn(c) && <><GoogleButton locale={l} next={next} label={t.google} /><p className="my-4 text-center text-xs font-bold uppercase text-white/40">{t.or}</p></>}
      <AuthForm mode="register" captcha={captchaKey(c)} canReset={mailOn(c)} locale={l} next={next} t={t as unknown as Record<string, string>} errors={t.errors} />
      <p className="mt-6 text-sm text-white/60">{t.haveAcc} <Link href={`/${l}/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-lemon">{t.login}</Link></p>
    </section>
  );
}
