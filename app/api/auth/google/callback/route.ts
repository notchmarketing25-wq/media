import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { cfg, googleOn } from "@/lib/cfg";
import { siteOrigin } from "@/lib/origin";
import { one, run } from "@/lib/db";
import { startCustomerSession } from "@/lib/customer";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const u = new URL(req.url), origin = await siteOrigin();
  const jar = await cookies();
  let st: { state: string; l: string; next: string } = { state: "", l: "en", next: "" };
  try { st = JSON.parse(jar.get("nm_gstate")?.value ?? "{}"); } catch { /* ignore */ }
  jar.delete("nm_gstate");
  const l = st.l === "ar" ? "ar" : "en";
  const fail = (e: string) => NextResponse.redirect(new URL(`/${l}/login?err=${e}`, origin));
  const c = await cfg();
  const code = u.searchParams.get("code");
  if (!googleOn(c) || !code || !st.state || u.searchParams.get("state") !== st.state) return fail("GOOGLE");
  try {
    const tr = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, signal: AbortSignal.timeout(10000),
      body: new URLSearchParams({ code, client_id: c.google_client_id, client_secret: c.google_client_secret, redirect_uri: `${origin}/api/auth/google/callback`, grant_type: "authorization_code" }),
    });
    const tok = await tr.json();
    if (!tr.ok || !tok.id_token) return fail("GOOGLE");
    // id_token وصل مباشرة من جوجل عبر TLS، فنقرأ بياناته
    const p = JSON.parse(Buffer.from(String(tok.id_token).split(".")[1], "base64url").toString());
    if (p.aud !== c.google_client_id || !p.email || !(p.email_verified === true || p.email_verified === "true")) return fail("GOOGLE");
    const email = String(p.email).toLowerCase(), gid = String(p.sub), name = String(p.name || email.split("@")[0]).slice(0, 160);
    let cust = await one<{ id: number; active: number }>("SELECT id,active FROM customers WHERE google_id=?", [gid]);
    if (!cust) {
      cust = await one<{ id: number; active: number }>("SELECT id,active FROM customers WHERE email=?", [email]);
      if (cust) await run("UPDATE customers SET google_id=?, email_verified=1 WHERE id=?", [gid, cust.id]);
      else {
        const r = await run("INSERT INTO customers (name,email,phone,password_hash,google_id,email_verified) VALUES (?,?,?,?,?,1)", [name, email, "", "!", gid]);
        cust = { id: r.insertId, active: 1 };
      }
    }
    if (!cust.active) return fail("DISABLED");
    await startCustomerSession(cust.id);
    const next = /^\/(?![\/\\])/.test(st.next) && !/[\r\n]/.test(st.next) ? st.next : `/${l}/account`;
    return NextResponse.redirect(new URL(next, origin));
  } catch { return fail("GOOGLE"); }
}
