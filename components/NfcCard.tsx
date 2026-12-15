import { Icon } from "./Icon";

// كارت NFC بهوية NOTCH: أسود + أشكال البراند، شريحة، لوجو، رقم الكارت واسم صاحبه
export function NfcCard({ uid, holder, acctNo, linked, labels, locale }: { uid: string; holder: string; acctNo: number; linked: boolean; labels: { uid: string; holder: string; linked: string; unlinked: string; tap: string; acct: string }; locale: string }) {
  return (
    <div className="group mx-auto w-full max-w-md [perspective:1000px]" dir="ltr">
      <div className="relative aspect-[1.586] overflow-hidden rounded-[1.6rem] border border-white/15 bg-ink p-5 shadow-2xl shadow-pink/20 transition duration-500 [transform-style:preserve-3d] group-hover:[transform:rotateX(4deg)_rotateY(-6deg)_scale(1.02)] sm:p-6">
        {/* خلفية براندد */}
        <div className="absolute -right-10 -top-16 h-52 w-52 rotate-12 bg-pink/90 [clip-path:polygon(0_0,100%_0,60%_100%,0_100%)]" />
        <div className="absolute -right-4 -top-16 h-52 w-24 rotate-12 bg-lemon/90 [clip-path:polygon(0_0,100%_0,50%_100%,0_100%)]" />
        <div className="absolute -bottom-20 -left-12 h-56 w-56 rounded-full bg-turq/25 blur-2xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_120%,rgba(110,201,196,.25),transparent_55%)]" />
        <svg className="absolute inset-0 h-full w-full opacity-[.07]" aria-hidden><defs><pattern id="nc" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.2" fill="#fff" /></pattern></defs><rect width="100%" height="100%" fill="url(#nc)" /></svg>

        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/brand/notch.png" alt="NOTCH" className="h-6 w-auto sm:h-7" /><span className="text-white/40">×</span>{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/brand/media.png" alt="MEDIA" className="h-7 w-auto sm:h-8" /></div>
            <Icon n="nfc" className="h-7 w-7 text-white/90 sm:h-8 sm:w-8" />
          </div>
          <div className="flex items-center gap-3">
            {/* شريحة */}
            <span className="grid h-9 w-12 place-items-center rounded-md bg-gradient-to-br from-lemon via-[#d9d31a] to-[#a9a410] shadow-inner"><i className="block h-5 w-8 rounded-sm border border-black/25" /></span>
            <span className="text-[10px] font-black uppercase tracking-[0.25em] text-white/50">{labels.tap}</span>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/45">{labels.uid}</p>
            <p className="font-mono text-xl font-black tracking-[0.18em] text-white sm:text-2xl">{uid || "•••• •••• ••••"}</p>
            <div className="mt-2 flex items-end justify-between gap-3">
              <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/45">{labels.holder}</p><p className="truncate font-display text-sm font-black uppercase sm:text-base" dir={locale === "ar" ? "rtl" : "ltr"}>{holder}</p></div>
              <div className="shrink-0 text-end"><p className="text-[10px] font-bold uppercase tracking-[0.25em] text-white/45">{labels.acct}</p><p className="font-mono text-sm font-black text-turq">{acctNo}</p></div>
            </div>
          </div>
        </div>
        <span className={`absolute bottom-3 end-3 hidden rounded-full px-3 py-0.5 text-[10px] font-black sm:block ${linked ? "bg-turq text-ink" : "bg-white/15 text-white/70"}`} style={{ display: "none" }}>{linked ? labels.linked : labels.unlinked}</span>
      </div>
      <p className={`mx-auto mt-3 w-fit rounded-full px-4 py-1 text-xs font-black ${linked ? "bg-turq text-ink" : "bg-white/10 text-white/60"}`}>{linked ? labels.linked : labels.unlinked}</p>
    </div>
  );
}
