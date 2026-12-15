import Link from "next/link";
import { notFound } from "next/navigation";
import { one, q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { resources } from "@/lib/resources";
import { PageHead } from "@/components/admin";
import { ResourceForm } from "@/components/AdminForms";

export default async function EditPage({ params }: { params: Promise<{ resource: string; id: string }> }) {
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
      if (f.name === "published_at") values[f.name] = new Date().toISOString().slice(0, 16);
    }
  } else {
    const row = await one<Record<string, string | number | null>>(`SELECT * FROM ${r.table} WHERE id=?`, [nid]);
    if (!row) notFound();
    values = row;
  }
  const categories = await q<{ id: number; name_ar: string }>("SELECT id,name_ar FROM categories ORDER BY sort_order,id");
  return (
    <>
      <PageHead title={isNew ? `${r.singular} جديد` : `تعديل ${r.singular}`}>
        {!isNew && r.publicPath && values.slug && values.status === "published" && <a href={`/ar/${r.publicPath}/${values.slug}`} target="_blank" className="text-sm font-bold text-turq">معاينة ↗</a>}
        <Link href={`/admin/${r.key}`} className="text-sm font-bold text-white/60">← رجوع</Link>
      </PageHead>
      <ResourceForm resKey={r.key} id={isNew ? null : nid} fields={r.fields} values={values} categories={categories} />
    </>
  );
}
