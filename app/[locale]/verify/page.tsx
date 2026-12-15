import Link from "next/link";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { str } from "@/lib/strings";
import { peekToken } from "@/lib/authmail";
import { confirmEmail } from "@/app/customer-actions";

export const metadata = { robots: { index: false, follow: false } };
export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ token?: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const token = (await searchParams).token ?? "";
  const t = str(l).acc, ok = await peekToken(token, "verify");
  return (
    <section className="mx-auto max-w-md py-16 text-center">
      <h1 className="mb-6 font-display text-3xl font-black">{t.confirmEmail}</h1>
      {ok ? (
        <form action={confirmEmail.bind(null, l)}><input type="hidden" name="token" value={token} /><button className="rounded-full bg-pink px-10 py-3 font-black">{t.confirmBtn}</button></form>
      ) : <p className="rounded-xl bg-pink/20 p-4 font-bold text-pink">{t.errors.TOKEN} <Link href={`/${l}/login`} className="underline">{t.login}</Link></p>}
    </section>
  );
}
