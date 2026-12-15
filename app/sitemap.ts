import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/origin";
import { q } from "@/lib/db";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await siteOrigin();
  const out: MetadataRoute.Sitemap = [];
  const add = (path: string, lastModified?: Date, priority = 0.6) => { for (const l of ["ar", "en"]) out.push({ url: `${base}/${l}${path}`, lastModified, priority, alternates: { languages: { ar: `${base}/ar${path}`, en: `${base}/en${path}` } } }); };
  for (const p of ["", "/events", "/news", "/sponsors", "/past-works", "/about", "/advertise"]) add(p, undefined, p === "" ? 1 : 0.7);
  try {
    const ev = await q<{ slug: string; u: Date }>("SELECT slug, COALESCE(updated_at, created_at) u FROM events WHERE status='published'");
    ev.forEach((e) => add(`/events/${e.slug}`, new Date(e.u), 0.9));
    const nw = await q<{ slug: string; u: Date }>("SELECT slug, published_at u FROM news WHERE status='published'");
    nw.forEach((n) => add(`/news/${n.slug}`, new Date(n.u), 0.6));
  } catch { /* DB مش جاهزة: الصفحات الثابتة بس */ }
  return out;
}
