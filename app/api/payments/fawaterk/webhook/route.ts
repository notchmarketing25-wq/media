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
  const code = String(payload.order_code ?? "");
  const order = (code && (await one<{ id: number; status: string }>("SELECT id,status FROM orders WHERE code=?", [code])))
    || (p.invoice_id ? await one<{ id: number; status: string }>("SELECT id,status FROM orders WHERE gateway_ref=?", [String(p.invoice_id)]) : undefined);

  const verified = verifyHash(p);
  if (verified && code.startsWith("TU")) {
    await run("INSERT INTO payment_events (order_id,gateway,verified,raw) VALUES (?,?,?,?)", [null, "fawaterk-topup", 1, raw.slice(0, 20000)]);
    if (String(p.invoice_status ?? p.status ?? "").toLowerCase() === "paid") await creditTopup(code);
    return NextResponse.json({ ok: true });
  }
  await run("INSERT INTO payment_events (order_id,gateway,verified,raw) VALUES (?,?,?,?)", [order?.id ?? null, "fawaterk", verified ? 1 : 0, raw.slice(0, 20000)]);

  if (!verified || !order) return NextResponse.json({ ok: false }, { status: verified ? 404 : 401 });
  const status = String(p.invoice_status ?? p.status ?? "").toLowerCase();
  if (status === "paid") { await markPaid(order.id, { force: true, note: `Fawaterk paid (invoice ${p.invoice_id}, ref ${p.referenceNumber ?? "-"})` }); await scheduleDelivery(order.id); }
  return NextResponse.json({ ok: true });
}
