import { NextResponse } from "next/server";
import { one, run } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ad = await one<{ link_url: string | null }>("SELECT link_url FROM ads WHERE id=?", [Number(id)]);
  const origin = new URL(req.url).origin;
  if (!ad) return NextResponse.redirect(origin);
  await run("UPDATE ads SET clicks=clicks+1 WHERE id=?", [Number(id)]);
  const target = ad.link_url || "/advertise";
  const url = /^https?:\/\//i.test(target) ? target : new URL(target.startsWith("/") ? target : `/${target}`, origin).toString();
  return NextResponse.redirect(url);
}
