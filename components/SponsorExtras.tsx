export function SponsorExtras({ token, assets }: { token: string; assets: string }) {
  let list: string[] = [];
  try { const a = JSON.parse(assets || "[]"); if (Array.isArray(a)) list = a; } catch { /* ignore */ }
  const link = `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/en/sponsor/${token}`;
  return (
    <section className="mt-10 rounded-2xl border border-white/10 p-5">
      <h2 className="mb-2 text-lg font-black">🔗 بوابة الراعي</h2>
      <p className="mb-2 text-sm text-white/50">ابعت الرابط ده للراعي. منه بيرفع اللوجو ومواد الحملة.</p>
      <a href={link} target="_blank" className="break-all text-sm font-bold text-turq" dir="ltr">{link}</a>
      {list.length > 0 && <><h3 className="mb-2 mt-5 text-sm font-black">المواد المرفوعة</h3>
        <div className="flex flex-wrap gap-3">{list.map((u) => <a key={u} href={u} target="_blank">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={u} alt="" className="h-24 w-32 rounded-lg border border-white/15 object-cover" /></a>)}</div></>}
    </section>
  );
}
