import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { cfg } from "@/lib/cfg";
import { run } from "@/lib/db";

export const dynamic = "force-dynamic";
const MAP: Record<string, string> = { "email.sent": "sent", "email.delivered": "delivered", "email.delivery_delayed": "delayed", "email.bounced": "bounced", "email.complained": "complained", "email.failed": "failed", "email.opened": "opened", "email.clicked": "opened" };
const RANK: Record<string, number> = { sent: 1, delayed: 2, delivered: 3, opened: 4, failed: 5, bounced: 5, complained: 5 };

// Webhook من Resend (Svix). بنتحقق من التوقيع بالـ signing secret (whsec_...) المحفوظ في الإعدادات.
export async function POST(req: Request) {
  const c = await cfg();
  const raw = await req.text();
  const secret = c.resend_webhook_secret;
  if (!secret) return NextResponse.json({ error: "webhook secret not set" }, { status: 400 });
  const id = req.headers.get("svix-id") ?? "", ts = req.headers.get("svix-timestamp") ?? "", sigs = req.headers.get("svix-signature") ?? "";
  if (!id || !ts || Math.abs(Date.now() / 1000 - Number(ts)) > 600) return NextResponse.json({ error: "bad timestamp" }, { status: 400 });
  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expect = createHmac("sha256", key).update(`${id}.${ts}.${raw}`).digest();
  const ok = sigs.split(" ").some((p) => { const [, v] = p.split(","); if (!v) return false; const b = Buffer.from(v, "base64"); return b.length === expect.length && timingSafeEqual(b, expect); });
  if (!ok) return NextResponse.json({ error: "bad signature" }, { status: 401 });
  let ev: { type?: string; data?: { email_id?: string; bounce?: { message?: string } } };
  try { ev = JSON.parse(raw); } catch { return NextResponse.json({ error: "bad json" }, { status: 400 }); }
  const st = MAP[ev.type ?? ""], eid = ev.data?.email_id;
  if (st && eid) {
    // ما بننزلش الحالة (مثلاً من delivered لـ sent لو الأحداث وصلت بترتيب مختلف)
    const rank = RANK[st];
    await run(
      `UPDATE mail_log SET status=?, status_at=NOW(), error=IF(?<>'',?,error) WHERE resend_id=? AND (status IS NULL OR FIELD(status,'sent','delayed','delivered','opened','failed','bounced','complained') <= FIELD(?,'sent','delayed','delivered','opened','failed','bounced','complained') OR ?>=5)`,
      [st, ev.data?.bounce?.message ?? "", (ev.data?.bounce?.message ?? "").slice(0, 400), eid, st, rank],
    );
  }
  return NextResponse.json({ ok: true });
}
