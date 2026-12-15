import Link from "next/link";
import { Logo } from "./Logo";
import { t, type Locale } from "@/lib/i18n";
import { str } from "@/lib/strings";
import { getCustomer } from "@/lib/customer";

export async function Header({ l }: { l: Locale }) {
  const me = await getCustomer();
  const d = t(l);
  const other = l === "ar" ? "en" : "ar";
  const x = str(l).nav;
  const links = [["events", d.nav.events], ["past-works", x.past], ["news", d.nav.news], ["sponsors", x.sponsors], ["about", d.nav.about]] as const;
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-5 py-3">
        <Link href={`/${l}`} aria-label="NOTCH Media"><Logo className="h-11" label="#EE1F6F" /></Link>
        <nav className="ms-auto hidden items-center gap-6 text-sm font-bold md:flex">
          {links.map(([p, name]) => <Link key={p} href={`/${l}/${p}`} className="hover:text-lemon">{name}</Link>)}
        </nav>
        <Link href={`/${l}/advertise`} className="ms-auto rounded-full bg-pink px-4 py-2 text-sm font-black md:ms-0">{d.nav.advertise}</Link>
        <Link href={`/${l}/${me ? "account" : "login"}`} className="text-sm font-bold">{me ? x.account : x.login}</Link>
        <Link href={`/${other}`} className="text-sm font-bold text-turq">{d.lang}</Link>
      </div>
      <nav className="flex justify-center gap-6 border-t border-white/10 py-2 text-xs font-bold md:hidden">
        {links.map(([p, name]) => <Link key={p} href={`/${l}/${p}`}>{name}</Link>)}
      </nav>
    </header>
  );
}
