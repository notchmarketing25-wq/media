import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { one, run } from "./db";
import { secret } from "./auth";

export type Customer = { id: number; name: string; email: string; phone: string; balance: number; points: number; nfc_uid?: string | null; verified?: boolean };
const COOKIE = "nm_customer", TTL = 60 * 60 * 24 * 30;
const sign = (d: string) => createHmac("sha256", secret()).update("customer:" + d).digest("base64url");

export async function startCustomerSession(cid: number) {
  const data = Buffer.from(JSON.stringify({ cid, exp: Date.now() + TTL * 1000 })).toString("base64url");
  (await cookies()).set(COOKIE, `${data}.${sign(data)}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: TTL });
  await run("UPDATE customers SET last_login=NOW() WHERE id=?", [cid]);
}
export async function endCustomerSession() { (await cookies()).delete(COOKIE); }

export async function getCustomer(): Promise<Customer | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [data, sig] = raw.split(".");
  if (!data || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(data));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const { cid, exp } = JSON.parse(Buffer.from(data, "base64url").toString());
    if (!cid || exp < Date.now()) return null;
    const c = await one<Customer>("SELECT id,name,email,phone,balance,points,nfc_uid,email_verified verified FROM customers WHERE id=? AND active=1", [cid]);
    return c ? { ...c, balance: Number(c.balance), points: Number(c.points), verified: !!c.verified } : null;
  } catch { return null; }
}
