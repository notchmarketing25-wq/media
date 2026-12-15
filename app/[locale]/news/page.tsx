import { notFound } from "next/navigation";
import { isLocale, t } from "@/lib/i18n";
import { news } from "@/lib/data";
import { NewsCard, SectionTitle } from "@/components/ui";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  if (!isLocale(l)) notFound();
  const d = t(l);
  return (
    <section className="py-12">
      <SectionTitle eyebrow="NEWS" title={d.nav.news} />
      <div className="grid gap-5 md:grid-cols-3">{news.map((n) => <NewsCard key={n.slug} n={n} l={l} />)}</div>
    </section>
  );
}
