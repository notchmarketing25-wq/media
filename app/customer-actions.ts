"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { one, run } from "@/lib/db";
import { endCustomerSession, getCustomer, startCustomerSession } from "@/lib/customer";
import { hashPassword, verifyPassword } from "@/lib/password";
import { selfCancel, transferTicket } from "@/lib/account";

type St = { error?: string; ok?: string } | null;
const attempts = new Map<string, { n: number; t: number }>();
const L = (l: string) => (l === "ar" ? "ar" : "en");
const safeNext = (n: string, l: string) => (n.startsWith("/") && !n.startsWith("//") ? n : `/${l}/account`);

export async function registerCustomer(locale: string, _: unknown, fd: FormData): Promise<St> {
  const l = L(locale);
  const name = String(fd.get("name") || "").trim().slice(0, 160), email = String(fd.get("email") || "").trim().toLowerCase().slice(0, 190);
  const phone = String(fd.get("phone") || "").replace(/[^\d+]/g, "").slice(0, 30), pass = String(fd.get("password") || "");
  if (String(fd.get("website") || "")) return null;
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || phone.length < 8) return { error: "INVALID" };
  if (pass.length < 8) return { error: "WEAK" };
  if (await one("SELECT id FROM customers WHERE email=?", [email])) return { error: "EXISTS" };
  const r = await run("INSERT INTO customers (name,email,phone,password_hash) VALUES (?,?,?,?)", [name, email, phone, await hashPassword(pass)]);
  await startCustomerSession(r.insertId);
  redirect(safeNext(String(fd.get("next") || ""), l));
}

export async function loginCustomer(locale: string, _: unknown, fd: FormData): Promise<St> {
  const l = L(locale);
  const email = String(fd.get("email") || "").trim().toLowerCase(), pass = String(fd.get("password") || "");
  const rec = attempts.get(email);
  if (rec && rec.n >= 5 && Date.now() - rec.t < 15 * 60_000) return { error: "LOCKED" };
  const u = await one<{ id: number; password_hash: string }>("SELECT id,password_hash FROM customers WHERE email=? AND active=1", [email]);
  if (!u || !(await verifyPassword(pass, u.password_hash))) { attempts.set(email, { n: (rec?.n ?? 0) + 1, t: Date.now() }); return { error: "BAD" }; }
  attempts.delete(email);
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
