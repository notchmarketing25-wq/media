import { NextResponse } from "next/server";
import { one, run } from "@/lib/db";
import { verifyHash } from "@/lib/fawaterk";
import { markPaid } from "@/lib/tickets";
import { scheduleDelivery } from "@/lib/deliver";
import { creditTopup } from "@/lib/account";

export const dynamic = "force-dynamic";

// اضبط في لوحة Fawaterk رابط الـ webhook:  https://دومينك/api/payments/fawaterk/webhook
export async function POST(req: Request) {
  const raw = await req.text();
  let p: Record<string, any> = {}; // eslint-disable-line @typescript-eslint/no-explicit-any
  try { p = JSON.parse(raw); } catch { new URLSearchParams(raw).forEach((v, k) => (p[k] = v)); }

  let payload: Record<string, any> = {}; // eslint-disable-line @typescript-eslint/no-explicit-any
  try { payload = typeof p.pay_load === "string" ? JSON.parse(p.pay_load) : p.pay_load ?? {}; } catch { /* ignore */ }
  // الربط بالفاتورة الموقّعة (invoice_id) فقط — pay_load مش موقّع فمنثقش فيه
  const verified = await verifyHash(p);
  const inv = p.invoice_id ? String(p.invoice_id) : "";
  const top = verified && inv ? await one<{ code: string }>("SELECT code FROM topups WHERE gateway_ref=?", [inv]) : undefined;
  const order = verified && inv && !top ? await one<{ id: number; status: string }>("SELECT id,status FROM orders WHERE gateway_ref=?", [inv]) : undefined;
  void payload;
  if (top) {
    await run("INSERT INTO payment_events (order_id,gateway,verified,raw) VALUES (?,?,?,?)", [null, "fawaterk-topup", 1, raw.slice(0, 20000)]);
    if (String(p.invoice_status ?? p.status ?? "").toLowerCase() === "paid") await creditTopup(top.code);
    return NextResponse.json({ ok: true });
  }
  if (!verified) return NextResponse.json({ ok: false }, { status: 401 }); // مفيش تخزين لطلبات مش موقّعة
  await run("INSERT INTO payment_events (order_id,gateway,verified,raw) VALUES (?,?,?,?)", [order?.id ?? null, "fawaterk", 1, raw.slice(0, 20000)]);
  if (!order) return NextResponse.json({ ok: false }, { status: 404 });
  const status = String(p.invoice_status ?? p.status ?? "").toLowerCase();
  if (status === "paid") { await markPaid(order.id, { force: true, note: `Fawaterk paid (invoice ${p.invoice_id}, ref ${p.referenceNumber ?? "-"})` }); await scheduleDelivery(order.id); }
  return NextResponse.json({ ok: true });
}
