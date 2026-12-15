import { headers } from "next/headers";
// عنوان الموقع الحقيقي خلف بروكسي Hostinger
export async function siteOrigin(): Promise<string> {
  const env = process.env.NEXT_PUBLIC_SITE_URL;
  if (env && !/CHANGE_ME|your-domain/i.test(env)) return env.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
}
