"use server";
import { one, run } from "@/lib/db";
import { genCode } from "@/lib/tickets";
import { captchaOk } from "@/lib/captcha";

export async function submitSponsorLead(_: unknown, fd: FormData): Promise<{ ok?: boolean; error?: boolean }> {
  if (String(fd.get("website") || "")) return { ok: true }; // honeypot
  if (!(await captchaOk(fd))) return { error: true };
  const company = String(fd.get("company") || "").trim().slice(0, 190);
  const contact = String(fd.get("contact") || "").trim().slice(0, 160);
  const phone = String(fd.get("phone") || "").trim().slice(0, 60);
  const email = String(fd.get("email") || "").trim().slice(0, 190);
  const pkg = Number(fd.get("package_id")) || null;
  if (!company || !contact || !phone) return { error: true };
  if (pkg && !(await one("SELECT id FROM sponsor_packages WHERE id=? AND active=1", [pkg]))) return { error: true };
  await run("INSERT INTO sponsors (company,contact_name,phone,email,package_id,billing,status,access_token) VALUES (?,?,?,?,?,?,'lead',?)", [company, contact, phone, email || null, pkg, fd.get("billing") === "yearly" ? "yearly" : "monthly", genCode(24)]);
  return { ok: true };
}
