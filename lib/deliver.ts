import { after } from "next/server";
import QRCode from "qrcode";
import { one, q, run } from "./db";
import { cfg, mailOn, on, waOn } from "./cfg";
import { sendMail, sendWhatsApp } from "./mail";
import { emailShell, esc } from "./authmail";
import { qrPayload } from "./tickets";
import { siteOrigin } from "./origin";

type O = { id: number; code: string; name: string; email: string; phone: string; locale: string; title_en: string; title_ar: string | null; starts_at: string; venue_en: string | null; delivered_at: string | null };

// بيبعت التذاكر (إيميل + واتساب) بعد الدفع. بيتنفّذ بعد ما الرد يتبعت للعميل عشان ما يبطّأش الحجز.
export async function scheduleDelivery(orderId: number) {
  const origin = await siteOrigin();
  after(async () => { try { await deliverOrder(orderId, origin); } catch (e) { console.error("[deliver]", e instanceof Error ? e.message : e); } });
}

export async function deliverOrder(orderId: number, origin: string, force = false): Promise<{ email: boolean; whatsapp: boolean }> {
  const res = { email: false, whatsapp: false };
  const o = await one<O>(`SELECT o.id,o.code,o.name,o.email,o.phone,o.locale,o.delivered_at,e.title_en,e.title_ar,e.starts_at,e.venue_en FROM orders o JOIN events e ON e.id=o.event_id WHERE o.id=? AND o.status='paid'`, [orderId]);
  if (!o || (o.delivered_at && !force)) return res;
  const c = await cfg();
  const l = o.locale === "ar" ? "ar" : "en", ar = l === "ar";
  const title = (ar && o.title_ar) || o.title_en;
  const url = `${origin}/${l}/order/${o.code}`;
  const when = new Date(o.starts_at.replace(" ", "T")).toLocaleString(ar ? "ar-EG" : "en-GB", { dateStyle: "medium", timeStyle: "short" });
  if (on(c.email_tickets) && mailOn(c) && o.email) {
    const tickets = await q<{ code: string; tier_name: string; seat_label: string | null }>("SELECT code,tier_name,seat_label FROM tickets WHERE order_id=? AND voided=0", [o.id]);
    const atts = await Promise.all(tickets.map(async (t, i) => ({ filename: `ticket-${i + 1}.png`, content: (await QRCode.toDataURL(qrPayload(t.code), { margin: 1, width: 360 })).split(",")[1], content_id: `qr${i}` })));
    const rows = tickets.map((t, i) => `<div style="background:#fff;color:#111;border-radius:12px;padding:14px;margin:10px 0;text-align:center"><img src="cid:qr${i}" width="180" height="180" alt="QR"><div style="font-weight:800;margin-top:6px">${esc(t.tier_name)}${t.seat_label ? " · " + esc(t.seat_label) : ""}</div><div style="font-family:monospace;color:#666;font-size:12px">${esc(t.code)}</div></div>`).join("");
    const body = `${esc(title)}<br>${esc(when)}${o.venue_en ? "<br>" + esc(o.venue_en) : ""}${rows}`;
    res.email = await sendMail(o.email, ar ? `تذاكرك — ${title}` : `Your tickets — ${title}`, emailShell(ar ? "حجزك اتأكد" : "You're booked", body, { url, label: ar ? "فتح التذاكر" : "Open my tickets" }, ar), atts, c, "tickets");
  }
  if (on(c.wa_tickets) && waOn(c) && o.phone) {
    res.whatsapp = await sendWhatsApp(o.phone, ar ? `أهلاً ${o.name}، تذاكرك لفعالية ${title} جاهزة: ${url}` : `Hi ${o.name}, your tickets for ${title} are ready: ${url}`, [o.name, title, url], c);
  }
  if (res.email || res.whatsapp) await run("UPDATE orders SET delivered_at=NOW() WHERE id=?", [orderId]);
  return res;
}
