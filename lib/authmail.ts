import { createHash, randomBytes } from "node:crypto";
import { one, run } from "./db";
import { cfg, mailOn } from "./cfg";
import { sendMail } from "./mail";
import { siteOrigin } from "./origin";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export async function issueToken(customerId: number, kind: "verify" | "reset", hours: number): Promise<string> {
  const raw = randomBytes(32).toString("hex");
  await run("UPDATE auth_tokens SET used_at=NOW() WHERE customer_id=? AND kind=? AND used_at IS NULL", [customerId, kind]);
  await run("INSERT INTO auth_tokens (customer_id,kind,token_hash,expires_at) VALUES (?,?,?, NOW() + INTERVAL ? HOUR)", [customerId, kind, sha(raw), hours]);
  return raw;
}
export async function consumeToken(raw: string, kind: "verify" | "reset"): Promise<number | null> {
  if (!/^[a-f0-9]{64}$/.test(raw)) return null;
  const t = await one<{ id: number; customer_id: number }>("SELECT id,customer_id FROM auth_tokens WHERE token_hash=? AND kind=? AND used_at IS NULL AND expires_at>NOW()", [sha(raw), kind]);
  if (!t) return null;
  const r = await run("UPDATE auth_tokens SET used_at=NOW() WHERE id=? AND used_at IS NULL", [t.id]);
  return r.affectedRows ? t.customer_id : null;
}
export async function peekToken(raw: string, kind: "verify" | "reset"): Promise<boolean> {
  if (!/^[a-f0-9]{64}$/.test(raw)) return false;
  return !!(await one("SELECT 1 x FROM auth_tokens WHERE token_hash=? AND kind=? AND used_at IS NULL AND expires_at>NOW()", [sha(raw), kind]));
}

export function emailShell(title: string, body: string, cta?: { url: string; label: string }, rtl = false): string {
  return `<div style="background:#0D0F0E;padding:32px 12px;font-family:Arial,Helvetica,sans-serif" dir="${rtl ? "rtl" : "ltr"}">
  <div style="max-width:520px;margin:0 auto;background:#16191a;border-radius:16px;padding:32px;color:#fff">
    <p style="margin:0 0 16px;font-weight:800;letter-spacing:2px;color:#EE1F6F;font-size:13px">NOTCH MEDIA</p>
    <h1 style="margin:0 0 12px;font-size:22px">${title}</h1>
    <div style="color:#cfd3d1;line-height:1.7;font-size:15px">${body}</div>
    ${cta ? `<p style="margin:28px 0 8px"><a href="${cta.url}" style="background:#EE1F6F;color:#fff;text-decoration:none;font-weight:800;padding:12px 28px;border-radius:999px;display:inline-block">${cta.label}</a></p><p style="color:#8a908d;font-size:12px;word-break:break-all">${cta.url}</p>` : ""}
  </div></div>`;
}

export async function sendVerification(customerId: number, email: string, name: string, l: "ar" | "en"): Promise<boolean> {
  const c = await cfg();
  if (!mailOn(c)) return false;
  const url = `${await siteOrigin()}/${l}/verify?token=${await issueToken(customerId, "verify", 48)}`;
  const ar = l === "ar";
  return sendMail(email, ar ? "أكّد إيميلك — NOTCH Media" : "Confirm your email — NOTCH Media",
    emailShell(ar ? "أهلاً " + esc(name) : "Welcome, " + esc(name), ar ? "اضغط الزر لتأكيد إيميلك وتفعيل حسابك. الرابط صالح 48 ساعة." : "Tap the button to confirm your email and activate your account. The link is valid for 48 hours.", { url, label: ar ? "تأكيد الإيميل" : "Confirm email" }, ar), undefined, c, "verify");
}
export async function sendReset(customerId: number, email: string, l: "ar" | "en"): Promise<boolean> {
  const c = await cfg();
  if (!mailOn(c)) return false;
  const url = `${await siteOrigin()}/${l}/reset?token=${await issueToken(customerId, "reset", 2)}`;
  const ar = l === "ar";
  return sendMail(email, ar ? "استعادة كلمة السر — NOTCH Media" : "Reset your password — NOTCH Media",
    emailShell(ar ? "استعادة كلمة السر" : "Reset your password", ar ? "طلبت تغيير كلمة السر. الرابط صالح ساعتين. لو ماطلبتش ده تجاهل الرسالة." : "You asked to reset your password. The link is valid for 2 hours. If this wasn't you, ignore this email.", { url, label: ar ? "تغيير كلمة السر" : "Reset password" }, ar), undefined, c, "reset");
}
export const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
