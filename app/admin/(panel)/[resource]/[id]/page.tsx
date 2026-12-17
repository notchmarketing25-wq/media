import Link from "next/link";
import { notFound } from "next/navigation";
import { one, q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { resources } from "@/lib/resources";
import { PageHead } from "@/components/admin";
import { ResourceForm } from "@/components/AdminForms";
import { fawaterkEnabled } from "@/lib/fawaterk";
import { EventStats } from "@/components/EventStats";
import { TiersManager } from "@/components/TiersManager";
import { VenueDesignerSection } from "@/components/VenueDesignerSection";
import { Flash } from "@/components/admin";
import { aiOn, cfg } from "@/lib/cfg";
import { PackageFeatures } from "@/components/PackageFeatures";
import { SponsorExtras } from "@/components/SponsorExtras";

export default async function EditPage({ params, searchParams }: { params: Promise<{ resource: string; id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const { resource, id } = await params;
  const r = resources[resource];
  if (!r) notFound();
  const isNew = id === "new";
  const nid = Number(id);
  if (!isNew && !Number.isInteger(nid)) notFound();
  let values: Record<string, string | number | null> = {};
  if (isNew) {
    for (const f of r.fields) {
      if (f.type === "select" && f.options) values[f.name] = r.key === "ads" && f.name === "status" ? "active" : f.options[0].value;
      if (f.name === "allow_balance" || f.name === "allow_self_cancel" || f.name === "allow_transfer") values[f.name] = 1;
      if (f.name === "cancel_hours") values[f.name] = 24;
      if (f.name === "transfer_hours") values[f.name] = 1;
      if (f.name === "published_at") values[f.name] = new Date().toISOString().slice(0, 16);
    }
  } else {
    const row = await one<Record<string, string | number | null>>(`SELECT * FROM ${r.table} WHERE id=?`, [nid]);
    if (!row) notFound();
    values = row;
  }
  const sp = await searchParams;
  // الدفع الأونلاين يظهر بس لو مفاتيح Fawaterk متضافة
  const fwOn = await fawaterkEnabled();
  const fields = r.fields.map((f) => f.name === "payment_methods" ? { ...f, options: f.options!.filter((o) => o.value !== "fawaterk" || fwOn) } : f);
  const lookups = {
    categories: await q<{ id: number; label: string }>("SELECT id, COALESCE(name_en,name_ar) label FROM categories ORDER BY sort_order,id"),
    organizers: await q<{ id: number; label: string }>("SELECT id, name_en label FROM organizers ORDER BY name_en"),
    sponsor_packages: await q<{ id: number; label: string }>("SELECT id, name_en label FROM sponsor_packages ORDER BY sort_order,id"),
  };
  return (
    <>
      <PageHead title={isNew ? `${r.singular} جديد` : `تعديل ${r.singular}`}>
        {!isNew && r.publicPath && values.slug && values.status === "published" && <a href={`/en/${r.publicPath}/${values.slug}`} target="_blank" className="text-sm font-bold text-turq">معاينة ↗</a>}
        <Link href={`/admin/${r.key}`} className="text-sm font-bold text-white/60">← رجوع</Link>
      </PageHead>
      <Flash sp={sp} />
      {sp.err === "seat_dims" && <p className="mb-4 font-bold text-pink">حدد عدد الصفوف والمقاعد للفئة ذات المقاعد</p>}
      {sp.err === "seat_booked" && <p className="mb-4 font-bold text-pink">فيه مقاعد محجوزة خارج الأبعاد الجديدة — مش هينفع تصغّر الخريطة</p>}
      {sp.err === "tier_name" && <p className="mb-4 font-bold text-pink">اسم الفئة مطلوب</p>}
      <ResourceForm resKey={r.key} id={isNew ? null : nid} fields={fields} values={values} lookups={lookups} ai={aiOn(await cfg())} />
      {r.key === "sponsors" && !isNew && <SponsorExtras token={String(values.access_token ?? "")} assets={String(values.assets ?? "")} />}
      {r.key === "sponsor_packages" && !isNew && <PackageFeatures packageId={nid} />}
      {r.key === "events" && (isNew ? <p className="mt-10 rounded-2xl border border-dashed border-white/20 p-5 text-sm text-white/50">🎟️ احفظ الفعالية الأول، وبعدها هتظهر هنا إضافة فئات التذاكر (Regular / VIP…).</p> : <><EventStats eventId={nid} /><TiersManager eventId={nid} /><VenueDesignerSection eventId={nid} /></>)}
    </>
  );
}
