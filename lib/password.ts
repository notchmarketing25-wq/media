import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const scryptAsync = (p: string, s: Buffer) => new Promise<Buffer>((res, rej) => scrypt(p, s, 64, (e, k) => (e ? rej(e) : res(k))));

export async function hashPassword(p: string) {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await scryptAsync(p, salt)).toString("hex")}`;
}
export async function verifyPassword(p: string, stored: string) {
  const [s, h] = stored.split(":");
  if (!s || !h) return false;
  const a = await scryptAsync(p, Buffer.from(s, "hex"));
  const b = Buffer.from(h, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
