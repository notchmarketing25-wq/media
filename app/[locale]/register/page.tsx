import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { str } from "@/lib/strings";
import { getCustomer } from "@/lib/customer";
import { AuthForm } from "@/components/CustomerForms";

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const next = (await searchParams).next ?? "";
  if (await getCustomer()) redirect(`/${l}/account`);
  const t = str(l).acc;
  return (
    <section className="mx-auto max-w-md py-16">
      <h1 className="mb-6 font-display text-3xl font-black">{t.register}</h1>
      <AuthForm mode="register" locale={l} next={next} t={t as unknown as Record<string, string>} errors={t.errors} />
      <p className="mt-6 text-sm text-white/60">{t.haveAcc} <Link href={`/${l}/login${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-bold text-lemon">{t.login}</Link></p>
    </section>
  );
}
