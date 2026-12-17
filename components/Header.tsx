import Link from "next/link";
import { t, type Locale } from "@/lib/i18n";
import { str } from "@/lib/strings";
import { Logo } from "./Logo";
import { LangSwitch } from "./LangSwitch";
import { cfg } from "@/lib/cfg";
import { getCustomer } from "@/lib/customer";

export async function Header({ l }: { l: Locale }) {
  const me = await getCustomer();
  const d = t(l);
  const x = str(l).nav;
  const c = await cfg().catch(() => ({} as Record<string, string>));
  const hid = (p: string) => c[`nav_hide_${p}`] === "1";
  const links = ([["events", d.nav.events], ["past-works", x.past], ["news", d.nav.news], ["sponsors", x.sponsors], ["about", d.nav.about]] as const).filter(([p]) => !hid(p));
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/80 shadow-[0_1px_0_0_rgba(29,108,255,.5)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-3 sm:gap-4 sm:px-5">
        <Link href={`/${l}`} aria-label="Ceen" className="flex shrink-0 items-center" dir="ltr"><Logo className="h-6 w-auto sm:h-8" /></Link>
        <nav className="ms-auto hidden items-center gap-1 text-sm font-bold md:flex">
          {links.map(([p, name]) => <Link key={p} href={`/${l}/${p}`} className="rounded-full px-3 py-1.5 transition hover:bg-white/10 hover:text-lemon">{name}</Link>)}
        </nav>
        {!hid("advertise") && <Link href={`/${l}/advertise`} className="ms-auto shrink-0 rounded-full bg-pink px-3 py-1.5 text-xs font-black sm:px-4 sm:py-2 sm:text-sm md:ms-0">{d.nav.advertise}</Link>}
        <Link href={`/${l}/${me ? "account" : "login"}`} className="shrink-0 whitespace-nowrap text-xs font-bold sm:text-sm">{me ? x.account : x.login}</Link>
        <LangSwitch l={l} label={d.lang} />
      </div>
      <nav className="flex justify-center gap-6 border-t border-white/10 py-2 text-xs font-bold md:hidden">
        {links.map(([p, name]) => <Link key={p} href={`/${l}/${p}`}>{name}</Link>)}
      </nav>
    </header>
  );
}
