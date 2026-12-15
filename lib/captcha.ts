import { headers } from "next/headers";
import { cfg, captchaKey } from "./cfg";

// لو reCAPTCHA مفعّلة بنتحقق من التوكن عند جوجل. لو مش مفعّلة بنعدّي.
export async function captchaOk(fd: FormData): Promise<boolean> {
  const c = await cfg();
  if (!captchaKey(c)) return true;
  const token = String(fd.get("g-recaptcha-response") || "");
  if (!token) return false;
  try {
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
    const r = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: c.recaptcha_secret, response: token, ...(ip ? { remoteip: ip } : {}) }), signal: AbortSignal.timeout(8000),
    });
    const j = await r.json();
    if (!j.success) return false;
    // v3 بيرجّع score من 0 لـ 1؛ أقل من 0.4 يعتبر بوت
    return c.recaptcha_version === "v2" || (typeof j.score === "number" ? j.score >= 0.4 : true);
  } catch { return false; }
}
