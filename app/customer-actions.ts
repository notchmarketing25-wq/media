"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { one, run } from "@/lib/db";
import { endCustomerSession, getCustomer, startCustomerSession } from "@/lib/customer";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createInvoice, fawaterkEnabled } from "@/lib/fawaterk";
import { siteOrigin } from "@/lib/origin";
import { genCode } from "@/lib/code";
import { selfCancel, transferTicket } from "@/lib/account";
import { captchaOk } from "@/lib/captcha";
import { cfg, mailOn, on } from "@/lib/cfg";
import { consumeToken, sendReset, sendVerification } from "@/lib/authmail";

type St = { error?: string; ok?: string } | null;
const attempts = new Map<string, { n: number; t: number }>();
const L = (l: string) => (l === "ar" ? "ar" : "en");
const safeNext = (n: string, l: string) => (/^\/(?![\/\\])/.test(n) && !/[\r\n]/.test(n) ? n : `/${l}/account`);

export async function registerCustomer(locale: string, _: unknown, fd: FormData): Promise<St> {
  const l = L(locale);
  const name = String(fd.get("name") || "").trim().slice(0, 160), email = String(fd.get("email") || "").trim().toLowerCase().slice(0, 190);
  const phone = String(fd.get("phone") || "").replace(/[^\d+]/g, "").slice(0, 30), pass = String(fd.get("password") || "");
  if (String(fd.get("website") || "")) return null;
  if (!(await captchaOk(fd))) return { error: "CAPTCHA" };
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || phone.length < 8) return { error: "INVALID" };
  if (pass.length < 8) return { error: "WEAK" };
  if (await one("SELECT id FROM customers WHERE email=?", [email])) return { error: "EXISTS" };
  const c = await cfg(), verify = on(c.require_verify) && mailOn(c);
  const r = await run("INSERT INTO customers (name,email,phone,password_hash,email_verified) VALUES (?,?,?,?,?)", [name, email, phone, await hashPassword(pass), verify ? 0 : 1]);
  if (verify) { await sendVerification(r.insertId, email, name, l); return { ok: "VERIFY" }; }
  await startCustomerSession(r.insertId);
  redirect(safeNext(String(fd.get("next") || ""), l));
}

export async function loginCustomer(locale: string, _: unknown, fd: FormData): Promise<St> {
  const l = L(locale);
  const email = String(fd.get("email") || "").trim().toLowerCase(), pass = String(fd.get("password") || "");
  if (!(await captchaOk(fd))) return { error: "CAPTCHA" };
  const rec = attempts.get(email);
  if (rec && rec.n >= 5 && Date.now() - rec.t < 15 * 60_000) return { error: "LOCKED" };
  const u = await one<{ id: number; password_hash: string; email_verified: number }>("SELECT id,password_hash,email_verified FROM customers WHERE email=? AND active=1", [email]);
  if (!u || !(await verifyPassword(pass, u.password_hash))) { attempts.set(email, { n: (rec?.n ?? 0) + 1, t: Date.now() }); return { error: "BAD" }; }
  attempts.delete(email);
  if (!u.email_verified) return { error: "UNVERIFIED" };
  await startCustomerSession(u.id);
  redirect(safeNext(String(fd.get("next") || ""), l));
}

export async function logoutCustomer(locale: string) { await endCustomerSession(); redirect(`/${L(locale)}`); }

export async function cancelMyOrder(locale: string, orderId: number) {
  const me = await getCustomer();
  if (!me) redirect(`/${L(locale)}/login`);
  const r = await selfCancel(me.id, orderId);
  revalidatePath("/", "layout");
  redirect(`/${L(locale)}/account?${r.ok ? "cancelled=1" : `err=${r.error}`}`);
}

export async function transferMyTicket(locale: string, ticketId: number, _: unknown, fd: FormData): Promise<St> {
  const me = await getCustomer();
  if (!me) redirect(`/${L(locale)}/login`);
  const r = await transferTicket(me.id, ticketId, String(fd.get("to") || ""));
  if (!r.ok) return { error: r.error };
  revalidatePath("/", "layout");
  redirect(`/${L(locale)}/account?transferred=${encodeURIComponent(r.to)}`);
}

const mailHits = new Map<string, number[]>();
const tooMany = (key: string) => { const now = Date.now(), l = (mailHits.get(key) ?? []).filter((t) => now - t < 3_600_000); if (l.length >= 4) return true; mailHits.set(key, [...l, now]); return false; };

export async function forgotPassword(locale: string, _: unknown, fd: FormData): Promise<St> {
  const l = L(locale);
  if (!(await captchaOk(fd))) return { error: "CAPTCHA" };
  const email = String(fd.get("email") || "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "INVALID" };
  if (tooMany("f:" + email)) return { ok: "SENT" };
  const u = await one<{ id: number }>("SELECT id FROM customers WHERE email=? AND active=1", [email]);
  if (u) await sendReset(u.id, email, l);
  return { ok: "SENT" }; // نفس الرد سواء الإيميل موجود أو لا
}

export async function resetPassword(locale: string, _: unknown, fd: FormData): Promise<St> {
  const l = L(locale);
  const pass = String(fd.get("password") || "");
  if (pass.length < 8) return { error: "WEAK" };
  const cid = await consumeToken(String(fd.get("token") || ""), "reset");
  if (!cid) return { error: "TOKEN" };
  await run("UPDATE customers SET password_hash=?, email_verified=1 WHERE id=?", [await hashPassword(pass), cid]);
  redirect(`/${l}/login?reset=1`);
}

export async function confirmEmail(locale: string, fd: FormData) {
  const l = L(locale);
  const cid = await consumeToken(String(fd.get("token") || ""), "verify");
  if (!cid) redirect(`/${l}/login?err=TOKEN`);
  await run("UPDATE customers SET email_verified=1 WHERE id=?", [cid]);
  redirect(`/${l}/login?verified=1`);
}

export async function resendVerification(locale: string, _: unknown, fd: FormData): Promise<St> {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  if (!tooMany("v:" + email)) {
    const u = await one<{ id: number; name: string; email_verified: number }>("SELECT id,name,email_verified FROM customers WHERE email=? AND active=1", [email]);
    if (u && !u.email_verified) await sendVerification(u.id, email, u.name, L(locale));
  }
  return { ok: "SENT" };
}

export async function updateProfile(locale: string, _: unknown, fd: FormData): Promise<St> {
  const me = await getCustomer();
  if (!me) redirect(`/${L(locale)}/login`);
  const name = String(fd.get("name") || "").trim().slice(0, 160), phone = String(fd.get("phone") || "").replace(/[^\d+]/g, "").slice(0, 30);
  if (!name || (phone && phone.length < 8)) return { error: "INVALID" };
  await run("UPDATE customers SET name=?, phone=? WHERE id=?", [name, phone, me.id]);
  revalidatePath("/", "layout");
  return { ok: "SAVED" };
}

// شحن المحفظة أونلاين عبر Fawaterk
export async function startTopup(locale: string, _: unknown, fd: FormData): Promise<St> {
  const l = L(locale);
  const me = await getCustomer();
  if (!me) redirect(`/${l}/login`);
  if (!(await fawaterkEnabled())) return { error: "TOPUP_OFF" };
  const amount = Math.floor(Number(fd.get("amount")));
  if (!Number.isFinite(amount) || amount < 50 || amount > 20000) return { error: "TOPUP_AMOUNT" };
  if (!me.phone) return { error: "PHONE" };
  const code = "TU" + genCode(10);
  const r = await run("INSERT INTO topups (code,customer_id,amount) VALUES (?,?,?)", [code, me.id, amount]);
  let url: string;
  try {
    const inv = await createInvoice({ orderCode: code, total: amount, name: me.name, email: me.email, phone: me.phone, siteUrl: await siteOrigin(), locale: l, backPath: `/${l}/account?topup=1#wallet`, items: [{ name: "Wallet top-up", price: amount, quantity: 1 }] });
    await run("UPDATE topups SET gateway_ref=? WHERE id=?", [inv.invoiceId, r.insertId]);
    url = inv.url;
  } catch (e) {
    console.error("[fawaterk topup]", e instanceof Error ? e.message : e);
    await run("UPDATE topups SET status='failed' WHERE id=?", [r.insertId]);
    return { error: "PAYMENT" };
  }
  redirect(url);
}
