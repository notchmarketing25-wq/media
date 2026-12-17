import Link from "next/link";
import { getAds, getSettings } from "@/lib/content";
import { cfg } from "@/lib/cfg";
import { Logo } from "./Logo";
import { Icon } from "./Icon";
import type { Locale } from "@/lib/i18n";

type Slot = "top" | "inline" | "bottom";
const T = {
  ar: { tag: "إعلان", here: "أعلن معانا هنا", sub: "وصّل علامتك لآلاف الزوار كل أسبوع", cta: "اعرف أكتر" },
  en: { tag: "Ad", here: "Advertise with us here", sub: "Put your brand in front of thousands of weekly visitors", cta: "Learn more" },
};
const bg = { pink: "from-pink to-[#1246b8]", lemon: "from-lemon to-[#14a35a] text-ink", turq: "from-turq to-[#1f8bbf] text-ink" };

// بانر عريض: إعلان فعلي لو موجود، وإلا مساحة «أعلن معانا هنا» (بتتشغل/تتقفل من الإعدادات)
export async function WideBanner({ slot, l }: { slot: Slot; l: Locale }) {
  const c = await cfg();
  if (c.banners_enabled === "0") return null;
  const ads = await getAds(`banner_${slot}` as "banner_top");
  const t = T[l];
  const ad = ads.length ? ads[Math.floor(Date.now() / 60000) % ads.length] : null;
  if (!ad) {
    if (c.banners_placeholder === "0") return null;
    return (
      <Link href={`/${l}/advertise`} className="group relative my-6 flex items-center gap-4 overflow-hidden rounded-2xl border border-dashed border-white/20 bg-gradient-to-r from-white/[0.04] to-transparent px-5 py-4 transition hover:border-lemon md:gap-6 md:px-8 md:py-5">
        <span className="flex shrink-0 items-center gap-2"><Logo className="h-10 md:h-14" label="#1D6CFF" /><span className="rounded-md bg-lemon px-1.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-ink md:text-xs">{t.tag}</span></span>
        <div className="min-w-0 flex-1"><p className="truncate font-display text-lg font-black md:text-2xl">{t.here}</p><p className="hidden truncate text-sm text-white/50 sm:block">{t.sub}</p></div>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-lemon px-4 py-2 text-xs font-black text-ink transition group-hover:scale-105 md:text-sm"><Icon n="megaphone" className="h-4 w-4" />{t.cta}</span>
      </Link>
    );
  }
  const title = ad.title[l], text = ad.text[l];
  return (
    <a href={`/go/${ad.id}`} rel="sponsored" className={`group relative my-6 block overflow-hidden rounded-2xl bg-gradient-to-r ${bg[ad.color]} transition hover:scale-[1.005]`}>
      {ad.image && /* eslint-disable-next-line @next/next/no-img-element */ <img src={ad.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40 transition duration-500 group-hover:scale-105" />}
      <div className="relative flex items-center gap-4 px-5 py-5 md:px-8 md:py-7">
        <div className="min-w-0 flex-1"><p className="font-display text-xl font-black md:text-3xl">{title}</p>{text && <p className="mt-1 line-clamp-2 text-sm font-bold opacity-80 md:text-base">{text}</p>}</div>
        <span className="hidden shrink-0 rounded-full bg-black/30 px-5 py-2 text-sm font-black text-white sm:inline-block">{t.cta}</span>
      </div>
      <span className="absolute end-3 top-2 rounded bg-black/30 px-1.5 text-[10px] font-bold uppercase tracking-widest text-white/80">{t.tag}</span>
    </a>
  );
}
