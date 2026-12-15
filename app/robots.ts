import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/origin";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await siteOrigin();
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/ar/account", "/en/account", "/ar/order", "/en/order", "/go/"] }], sitemap: `${base}/sitemap.xml` };
}
