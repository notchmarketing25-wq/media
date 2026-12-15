import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import { str } from "@/lib/strings";
import { one } from "@/lib/db";
import { SponsorUpload } from "@/components/SponsorUpload";

export const metadata = { robots: { index: false, follow: false } };
type Sp = { company: string; contact_name: string | null; status: "lead" | "active" | "ended"; billing: string; ends_at: string | null; logo_url: string | null; assets: string | null; pname: string | null; pname_ar: string | null };

export default async function Portal({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const { locale: l, token } = await params;
  if (!isLocale(l)) notFound();
  const x = str(l).sp;
  const s = await one<Sp>("SELECT s.company,s.contact_name,s.status,s.billing,s.ends_at,s.logo_url,s.assets,p.name_en pname,p.name_ar pname_ar FROM sponsors s LEFT JOIN sponsor_packages p ON p.id=s.package_id WHERE s.access_token=?", [token]);
  if (!s) return <p className="py-24 text-center text-white/60">{x.notFound}</p>;
  let assets: string[] = []; try { const a = JSON.parse(s.assets || "[]"); if (Array.isArray(a)) assets = a; } catch { /* */ }
  return (
    <section className="mx-auto max-w-3xl py-12">
      <p className="text-xs font-bold uppercase tracking-[0.25em] text-lemon">{x.portal}</p>
      <h1 className="mt-2 font-display text-4xl font-black">{x.welcome}, {s.company}</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 p-4"><p className="text-xs font-bold text-white/50">{x.pkg}</p><p className="font-black">{(l === "ar" && s.pname_ar) || s.pname || "—"}</p></div>
        <div className="rounded-2xl border border-white/10 p-4"><p className="text-xs font-bold text-white/50">Status</p><p className="font-black">{x.status[s.status]}</p></div>
        <div className="rounded-2xl border border-white/10 p-4"><p className="text-xs font-bold text-white/50">{x.valid}</p><p className="font-black">{s.ends_at ? s.ends_at.slice(0, 10) : "—"}</p></div>
      </div>
      {s.status !== "ended" && (
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          <div><h2 className="mb-3 font-black">{x.logo}</h2>
            {s.logo_url && /* eslint-disable-next-line @next/next/no-img-element */ <img src={s.logo_url} alt="" className="mb-3 h-24 rounded-xl bg-white/10 p-2" />}
            <SponsorUpload token={token} kind="logo" label={x.uploadLogo} done={x.uploaded} /></div>
          <div><h2 className="mb-3 font-black">{x.assets}</h2>
            <div className="mb-3 flex flex-wrap gap-2">{assets.map((u) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={u} src={u} alt="" className="h-16 w-24 rounded-lg object-cover" />)}</div>
            <SponsorUpload token={token} kind="asset" label={x.uploadAsset} done={x.uploaded} /></div>
        </div>
      )}
    </section>
  );
}
