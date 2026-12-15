import { run } from "./db";
import { cfg, mailOn, waOn, type Cfg } from "./cfg";

async function log(channel: string, to: string, subject: string, ok: boolean, error = "") {
  try { await run("INSERT INTO mail_log (channel,recipient,subject,ok,error) VALUES (?,?,?,?,?)", [channel, to.slice(0, 190), subject.slice(0, 255), ok ? 1 : 0, error.slice(0, 500)]); } catch { /* ignore */ }
}

export type Attachment = { filename: string; content: string; content_id?: string };
// إرسال إيميل عبر Resend (https://resend.com). بيرجع true لو اتقبل.
export async function sendMail(to: string, subject: string, html: string, attachments?: Attachment[], c?: Cfg): Promise<boolean> {
  const k = c ?? (await cfg());
  if (!mailOn(k) || !to) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: `Bearer ${k.resend_key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: k.mail_from, to: [to], subject, html, ...(attachments?.length ? { attachments } : {}) }),
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) { await log("email", to, subject, false, `${r.status} ${(await r.text()).slice(0, 300)}`); return false; }
    await log("email", to, subject, true);
    return true;
  } catch (e) { await log("email", to, subject, false, e instanceof Error ? e.message : String(e)); return false; }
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
