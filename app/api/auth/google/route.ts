import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { cfg, googleOn } from "@/lib/cfg";
import { siteOrigin } from "@/lib/origin";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const u = new URL(req.url), origin = await siteOrigin();
  const l = u.searchParams.get("l") === "ar" ? "ar" : "en";
  const next = u.searchParams.get("next") ?? "";
  const c = await cfg();
  if (!googleOn(c)) return NextResponse.redirect(new URL(`/${l}/login`, origin));
  const state = randomBytes(16).toString("hex");
  const to = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  to.search = new URLSearchParams({ client_id: c.google_client_id, redirect_uri: `${origin}/api/auth/google/callback`, response_type: "code", scope: "openid email profile", state, prompt: "select_account" }).toString();
  const res = NextResponse.redirect(to);
  res.cookies.set("nm_gstate", JSON.stringify({ state, l, next }), { httpOnly: true, sameSite: "lax", secure: origin.startsWith("https"), path: "/", maxAge: 600 });
  return res;
}
