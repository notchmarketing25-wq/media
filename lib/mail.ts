import { one, run } from "./db";
import { cfg, mailOn, waOn, type Cfg } from "./cfg";

async function log(channel: string, to: string, subject: string, ok: boolean, error = "", kind?: string, resendId?: string) {
  try {
    const cu = channel === "email" ? await one<{ id: number }>("SELECT id FROM customers WHERE email=?", [to.toLowerCase()]) : null;
    await run("INSERT INTO mail_log (channel,recipient,subject,ok,error,customer_id,kind,resend_id,status,status_at) VALUES (?,?,?,?,?,?,?,?,?,NOW())",
      [channel, to.slice(0, 190), subject.slice(0, 255), ok ? 1 : 0, error.slice(0, 500), cu?.id ?? null, kind ?? null, resendId ?? null, ok ? "sent" : "failed"]);
  } catch { /* ignore */ }
}

export type Attachment = { filename: string; content: string; content_id?: string };
export type MailResult = { ok: boolean; error?: string; id?: string };
// تفسير أخطاء Resend الشائعة بالعربي
export function mailHint(err: string): string {
  if (/not verified/i.test(err)) {
    const d = err.match(/The ([\w.-]+) domain/i)?.[1];
    return `الدومين في عنوان المرسل${d ? ` (${d})` : ""} مش متحقق منه في Resend. كل دومين/دومين فرعي بيتحسب لوحده: لو المتحقق عندك media.notch.services لازم عنوان المرسل يكون بالظبط NOTCH Media <tickets@media.notch.services>. (onboarding@resend.dev للتجربة بس وبيبعت لإيميل حساب Resend نفسه).`;
  }
  if (/only send testing emails to your own/i.test(err)) return "بتستخدم onboarding@resend.dev: بيبعت لإيميل صاحب حساب Resend بس. تحقق من دومينك واستخدمه في عنوان المرسل.";
  if (/^401|API key is invalid|restricted_api_key/i.test(err)) return "الـ API key غلط أو صلاحياته محدودة. اعمل key جديد بصلاحية Sending access (أو Full access) وحطه هنا.";
  if (/^422|invalid.*from|from.*invalid/i.test(err)) return "صيغة عنوان المرسل غلط. استخدم: NOTCH Media <tickets@yourdomain.com>";
  if (/^429/.test(err)) return "عدّيت حد الإرسال في Resend. استنى شوية أو ارفع الخطة.";
  if (/fetch failed|ENOTFOUND|ECONN|timeout/i.test(err)) return "السيرفر مش قادر يوصل لـ api.resend.com. اتأكد إن الاستضافة بتسمح بالاتصال الخارجي.";
  if (/not configured/i.test(err)) return "لازم تحط Resend API key وعنوان المرسل في الإعدادات وتدوس حفظ.";
  return "";
}
// إرسال إيميل عبر Resend (https://resend.com) مع تفاصيل النتيجة.
export async function sendMailDetailed(to: string, subject: string, html: string, attachments?: Attachment[], c?: Cfg, kind?: string): Promise<MailResult> {
  const k = c ?? (await cfg());
  if (!to) return { ok: false, error: "no recipient" };
  if (!mailOn(k)) {
    const e = `not configured: ${!k.resend_key ? "Resend API key" : "عنوان المرسل (mail_from)"} فاضي`;
    await log("email", to, subject, false, e, kind); return { ok: false, error: e };
  }
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${k.resend_key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: k.mail_from, to: [to], subject, html, ...(attachments?.length ? { attachments } : {}) }),
      signal: AbortSignal.timeout(15000),
    });
    const txt = await r.text();
    if (!r.ok) { const e = `${r.status} ${txt.slice(0, 300)}`; await log("email", to, subject, false, e, kind); return { ok: false, error: e }; }
    let id: string | undefined; try { id = JSON.parse(txt).id; } catch { /* */ }
    await log("email", to, subject, true, "", kind, id);
    return { ok: true, id };
  } catch (e) { const m = e instanceof Error ? e.message : String(e); await log("email", to, subject, false, m, kind); return { ok: false, error: m }; }
}
export async function sendMail(to: string, subject: string, html: string, attachments?: Attachment[], c?: Cfg, kind?: string): Promise<boolean> {
  return (await sendMailDetailed(to, subject, html, attachments, c, kind)).ok;
}

// رقم واتساب بالصيغة الدولية بدون + (يدعم الأرقام المصرية 01xxxxxxxxx)
export function waNumber(phone: string): string {
  let d = phone.replace(/[^\d]/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0") && d.length === 11) d = "20" + d.slice(1);
  return d;
}
// واتساب Cloud API. لو فيه قالب (template) بنبعته، وإلا رسالة نصية (بتشتغل بس لو العميل كلّمك خلال 24 ساعة)
export async function sendWhatsApp(phone: string, text: string, params: string[] = [], c?: Cfg): Promise<boolean> {
  const k = c ?? (await cfg());
  if (!waOn(k)) return false;
  const to = waNumber(phone);
  if (to.length < 10) return false;
  const body = k.wa_template
    ? { messaging_product: "whatsapp", to, type: "template", template: { name: k.wa_template, language: { code: k.wa_template_lang || "ar" }, components: [{ type: "body", parameters: params.map((t) => ({ type: "text", text: t })) }] } }
    : { messaging_product: "whatsapp", to, type: "text", text: { body: text, preview_url: true } };
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${k.wa_phone_id}/messages`, {
      method: "POST", headers: { Authorization: `Bearer ${k.wa_token}`, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) { await log("whatsapp", to, text.slice(0, 80), false, `${r.status} ${(await r.text()).slice(0, 300)}`); return false; }
    await log("whatsapp", to, text.slice(0, 80), true);
    return true;
  } catch (e) { await log("whatsapp", to, text.slice(0, 80), false, e instanceof Error ? e.message : String(e)); return false; }
}
