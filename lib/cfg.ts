import { q } from "./db";

// إعدادات التكاملات: بتتخزن في جدول settings (من لوحة التحكم) ولو فاضية بنقرأ من متغيرات البيئة.
export const SECRET_KEYS = ["google_client_secret", "recaptcha_secret", "anthropic_key", "resend_key", "resend_webhook_secret", "wa_token", "fawaterk_api_key", "fawaterk_vendor_key"] as const;
export const FLAG_KEYS = ["google_enabled", "recaptcha_enabled", "ai_enabled", "require_verify", "email_tickets", "wa_tickets", "banners_enabled", "banners_placeholder", "nav_hide_events", "nav_hide_past-works", "nav_hide_news", "nav_hide_sponsors", "nav_hide_about", "nav_hide_advertise"] as const;
export const TEXT_KEYS = ["google_client_id", "recaptcha_site_key", "recaptcha_version", "ai_model", "mail_from", "wa_phone_id", "wa_template", "wa_template_lang", "fawaterk_base_url", ...["instapay", "wallet", "bank", "cash"].flatMap((m) => ["link", "account", "holder", "note_ar", "note_en", "qr"].map((f) => `pay_${m}_${f}`))] as const;
const ENV: Record<string, string> = {
  google_client_id: "GOOGLE_CLIENT_ID", google_client_secret: "GOOGLE_CLIENT_SECRET", recaptcha_site_key: "RECAPTCHA_SITE_KEY", recaptcha_secret: "RECAPTCHA_SECRET",
  anthropic_key: "ANTHROPIC_API_KEY", resend_key: "RESEND_API_KEY", mail_from: "MAIL_FROM", wa_token: "WHATSAPP_TOKEN", wa_phone_id: "WHATSAPP_PHONE_ID", fawaterk_api_key: "FAWATERK_API_KEY", fawaterk_vendor_key: "FAWATERK_VENDOR_KEY", fawaterk_base_url: "FAWATERK_BASE_URL",
};

export type Cfg = Record<string, string>;
export async function cfg(): Promise<Cfg> {
  const rows = await q<{ k: string; v: string | null }>("SELECT k,v FROM settings");
  const c: Cfg = Object.fromEntries(rows.map((r) => [r.k, r.v ?? ""]));
  for (const [k, e] of Object.entries(ENV)) if (!c[k] && process.env[e]) c[k] = process.env[e]!;
  return c;
}
export const on = (v?: string) => v === "1";
export const googleOn = (c: Cfg) => on(c.google_enabled) && !!c.google_client_id && !!c.google_client_secret;
export const captchaKey = (c: Cfg): string | null => (on(c.recaptcha_enabled) && c.recaptcha_site_key && c.recaptcha_secret ? `${c.recaptcha_version === "v2" ? "v2" : "v3"}:${c.recaptcha_site_key}` : null);
export const aiOn = (c: Cfg) => on(c.ai_enabled) && !!c.anthropic_key;
export const mailOn = (c: Cfg) => !!c.resend_key && !!c.mail_from;
export const waOn = (c: Cfg) => !!c.wa_token && !!c.wa_phone_id;
