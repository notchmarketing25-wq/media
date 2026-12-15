import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, timingSafeEqual } from "node:crypto";
import { one, run } from "./db";

export type User = { id: number; name: string; email: string; role: "admin" | "editor" };
const COOKIE = "nm_session";
const TTL = 60 * 60 * 24 * 7;

export function secret() {
  const s = process.env.SESSION_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET is required in production");
  return "dev-only-secret";
}
const sign = (d: string) => createHmac("sha256", secret()).update(d).digest("base64url");

export async function startSession(uid: number) {
  const data = Buffer.from(JSON.stringify({ uid, exp: Date.now() + TTL * 1000 })).toString("base64url");
  (await cookies()).set(COOKIE, `${data}.${sign(data)}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: TTL });
  await run("UPDATE users SET last_login = NOW() WHERE id = ?", [uid]);
}
export async function endSession() { (await cookies()).delete(COOKIE); }

export async function getUser(): Promise<User | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [data, sig] = raw.split(".");
  if (!data || !sig) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(data));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(data, "base64url").toString());
    if (exp < Date.now()) return null;
    return (await one<User>("SELECT id,name,email,role FROM users WHERE id=? AND active=1", [uid])) ?? null;
  } catch { return null; }
}

export async function requireUser(role?: "admin"): Promise<User> {
  const u = await getUser();
  if (!u) redirect("/admin/login");
  if (role && u.role !== role) redirect("/admin");
  return u;
}

export async function log(u: User, action: string, entity: string, id: number | null, label: string) {
  await run("INSERT INTO activity (user_id,user_name,action,entity,entity_id,label) VALUES (?,?,?,?,?,?)", [u.id, u.name, action, entity, id, label.slice(0, 250)]);
}
