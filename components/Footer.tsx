import { Logo } from "./Logo";
import { t, type Locale } from "@/lib/i18n";
import { getActiveSponsors } from "@/lib/content";
import { BrandWall } from "./BrandWall";
import { str } from "@/lib/strings";

export async function Footer({ l, s }: { l: Locale; s: Record<string, string> }) {
  const d = t(l);
  const brands = await getActiveSponsors();
  const wa = s.whatsapp, mail = s.email;
  const social = [["instagram", "Instagram"], ["facebook", "Facebook"], ["tiktok", "TikTok"], ["x", "X"], ["youtube", "YouTube"]].filter(([k]) => s[k]);
  return (
    <footer className="mt-24 border-t border-white/10 py-12">
      {brands.length > 0 && <div className="mx-auto mb-10 max-w-6xl px-5"><BrandWall brands={brands} l={l} title={str(l).sp.our} size="md" /></div>}
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 md:flex-row md:items-center">
        <div>
          <Logo className="h-14" label="#F0EA1E" />
          <p className="mt-3 text-sm text-white/50">{d.brandLine}</p>
          <p className="mt-3 flex items-center gap-2 text-xs text-white/40">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/brand/notch.png" alt="NOTCH Services" className="h-5 w-auto" />{l === "ar" ? "جزء من منظومة نوتش سيرفيس" : "Part of the NOTCH Services ecosystem"}</p>
        </div>
        <div className="text-sm text-white/60">
          <p className="mb-2 font-bold text-white">{d.footer.contact}</p>
          {wa && <a className="block hover:text-turq" href={`https://wa.me/${wa}`}>WhatsApp</a>}
          {mail && <a className="block hover:text-turq" href={`mailto:${mail}`}>{mail}</a>}
          {social.map(([k, name]) => <a key={k} className="me-4 inline-block hover:text-turq" href={s[k]}>{name}</a>)}
        </div>
      </div>
      <p className="mt-8 text-center text-xs text-white/30">© {new Date().getFullYear()} NOTCH Media — {d.footer.rights}</p>
    </footer>
  );
}
