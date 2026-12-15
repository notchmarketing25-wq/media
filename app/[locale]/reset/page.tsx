import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { str } from "@/lib/strings";
import { peekToken } from "@/lib/authmail";
import { ResetForm } from "@/components/CustomerForms";

export const metadata = { robots: { index: false, follow: false } };
export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ token?: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const token = (await searchParams).token ?? "";
  const t = str(l).acc, ok = await peekToken(token, "reset");
  return (
    <section className="mx-auto max-w-md py-16">
      <h1 className="mb-6 font-display text-3xl font-black">{t.newPassword}</h1>
      {ok ? <ResetForm locale={l} token={token} t={t as unknown as Record<string, string>} errors={t.errors} />
        : <p className="rounded-xl bg-pink/20 p-4 font-bold text-pink">{t.errors.TOKEN} <Link href={`/${l}/forgot`} className="underline">{t.forgot}</Link></p>}
    </section>
  );
}
