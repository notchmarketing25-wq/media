// منطق الحسابات: محفظة + نقاط ولاء (الدفتر ledger هو المصدر الوحيد للحقيقة، والرصيد بيتحسب منه)
import type { PoolConnection, RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { db } from "./db";
import { genCode } from "./code";

type R = RowDataPacket;
export const POINTS_CAP = 0.5; // أقصى نسبة من سعر التذاكر تتغطى بالنقاط

export async function withTx<T>(fn: (c: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await (await db()).getConnection();
  try { await conn.beginTransaction(); const r = await fn(conn); await conn.commit(); return r; }
  catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}

export async function lockCustomer(c: PoolConnection, id: number): Promise<R | undefined> {
  const [rows] = await c.query<R[]>("SELECT * FROM customers WHERE id=? FOR UPDATE", [id]);
  return rows[0];
}
async function sync(c: PoolConnection, id: number) {
  await c.query("UPDATE customers SET balance=(SELECT COALESCE(SUM(amount),0) FROM wallet_transactions WHERE customer_id=?), points=(SELECT COALESCE(SUM(points),0) FROM loyalty_ledger WHERE customer_id=?) WHERE id=?", [id, id, id]);
}
export async function walletTx(c: PoolConnection, customerId: number, type: "topup" | "purchase" | "refund" | "adjust", amount: number, orderId: number | null, note: string) {
  await c.query("INSERT INTO wallet_transactions (customer_id,type,amount,order_id,note) VALUES (?,?,?,?,?)", [customerId, type, amount, orderId, note.slice(0, 250)]);
  await sync(c, customerId);
}
export async function pointsTx(c: PoolConnection, customerId: number, points: number, reason: string, orderId: number | null) {
  if (!points) return;
  await c.query("INSERT INTO loyalty_ledger (customer_id,points,reason,order_id) VALUES (?,?,?,?)", [customerId, points, reason, orderId]);
  await sync(c, customerId);
}
const has = async (c: PoolConnection, orderId: number, reason: string) =>
  ((await c.query<R[]>("SELECT 1 FROM loyalty_ledger WHERE order_id=? AND reason=? LIMIT 1", [orderId, reason]))[0]).length > 0;

export async function earnPct(c: PoolConnection): Promise<number> {
  const [r] = await c.query<R[]>("SELECT v FROM settings WHERE k='loyalty_earn_pct'");
  const n = Number(r[0]?.v);
  return Number.isFinite(n) && n >= 0 && r[0]?.v !== "" && r[0]?.v != null ? n : 2;
}

export async function awardForOrder(c: PoolConnection, orderId: number) {
  const [[o]] = (await c.query<R[]>("SELECT customer_id,subtotal,discount FROM orders WHERE id=?", [orderId])) as unknown as [R[]];
  if (!o?.customer_id || (await has(c, orderId, "earn"))) return;
  const pts = Math.floor(Math.max(0, Number(o.subtotal) - Number(o.discount)) * (await earnPct(c)) / 100);
  if (pts <= 0) return;
  await lockCustomer(c, o.customer_id);
  await pointsTx(c, o.customer_id, pts, "earn", orderId);
  await c.query("UPDATE orders SET points_earned=? WHERE id=?", [pts, orderId]);
}
export async function releasePoints(c: PoolConnection, orderId: number) {
  const [[o]] = (await c.query<R[]>("SELECT customer_id,points_used FROM orders WHERE id=?", [orderId])) as unknown as [R[]];
  if (!o?.customer_id || o.points_used <= 0 || (await has(c, orderId, "release"))) return;
  await lockCustomer(c, o.customer_id);
  await pointsTx(c, o.customer_id, o.points_used, "release", orderId);
}
async function reverseEarned(c: PoolConnection, orderId: number) {
  const [[o]] = (await c.query<R[]>("SELECT customer_id,points_earned FROM orders WHERE id=?", [orderId])) as unknown as [R[]];
  if (!o?.customer_id || o.points_earned <= 0 || (await has(c, orderId, "reverse"))) return;
  const cu = await lockCustomer(c, o.customer_id);
  const amt = Math.min(o.points_earned, Math.max(0, Number(cu?.points ?? 0)));
  await pointsTx(c, o.customer_id, -amt, "reverse", orderId);
}

export async function sweepExpired() {
  const pool = await db();
  const [rows] = await pool.query<R[]>("SELECT id FROM orders WHERE status='pending' AND hold_expires_at < NOW() LIMIT 200");
  for (const r of rows) await withTx(async (c) => {
    const [u] = await c.query<ResultSetHeader>("UPDATE orders SET status='expired' WHERE id=? AND status='pending'", [r.id]);
    if (u.affectedRows) await releasePoints(c, r.id);
  });
}

// إغلاق طلب (إلغاء/استرداد) مع إلغاء التذاكر وإرجاع/سحب النقاط. refundAmount>0 → يتحوّل لمحفظة العميل
export async function closeOrderTx(c: PoolConnection, orderId: number, status: "cancelled" | "refunded", refundAmount = 0, note = "") {
  const [[o]] = (await c.query<R[]>("SELECT * FROM orders WHERE id=? FOR UPDATE", [orderId])) as unknown as [R[]];
  if (!o) throw new Error("NOT_FOUND");
  await c.query("UPDATE orders SET status=?, note=CONCAT(COALESCE(note,''), ?) WHERE id=?", [status, note ? `\n${note}` : "", orderId]);
  await c.query("UPDATE tickets SET voided=1 WHERE order_id=?", [orderId]);
  if (refundAmount > 0 && o.customer_id) { await lockCustomer(c, o.customer_id); await walletTx(c, o.customer_id, "refund", refundAmount, orderId, note || "Order refund"); }
  await releasePoints(c, orderId);
  if (o.status === "paid") await reverseEarned(c, orderId);
}

export type CancelResult = { ok: true; refund: number } | { ok: false; error: string };
export async function selfCancel(customerId: number, orderId: number): Promise<CancelResult> {
  return withTx(async (c) => {
    const [[o]] = (await c.query<R[]>(
      `SELECT o.*, (e.allow_self_cancel=1 AND e.starts_at > NOW() + INTERVAL e.cancel_hours HOUR) can_cancel
       FROM orders o JOIN events e ON e.id=o.event_id WHERE o.id=? AND o.customer_id=? FOR UPDATE`, [orderId, customerId])) as unknown as [R[]];
    if (!o || o.status !== "paid") return { ok: false, error: "NOT_ELIGIBLE" };
    if (!o.can_cancel) return { ok: false, error: "TOO_LATE" };
    const [[u]] = (await c.query<R[]>("SELECT COUNT(*) used FROM tickets WHERE order_id=? AND checked_in_at IS NOT NULL", [orderId])) as unknown as [R[]];
    const [[tr]] = (await c.query<R[]>("SELECT COUNT(*) n FROM ticket_transfers tt JOIN tickets t ON t.id=tt.ticket_id WHERE t.order_id=?", [orderId])) as unknown as [R[]];
    if (u.used > 0 || tr.n > 0) return { ok: false, error: "NOT_ELIGIBLE" };
    // رسوم الحجز مش بترجع في الإلغاء الشخصي
    const refund = Math.max(0, Number(o.total) - Number(o.fee));
    await closeOrderTx(c, orderId, "refunded", refund, "Self-cancel → wallet (service fee non-refundable)");
    return { ok: true, refund };
  });
}

export type TransferResult = { ok: true; to: string } | { ok: false; error: string };
export async function transferTicket(customerId: number, ticketId: number, identifier: string): Promise<TransferResult> {
  const id = identifier.trim().toLowerCase();
  if (!id) return { ok: false, error: "RECIPIENT" };
  return withTx(async (c) => {
    const [[t]] = (await c.query<R[]>(
      `SELECT t.*, o.event_id, (e.allow_transfer=1 AND e.starts_at > NOW() + INTERVAL e.transfer_hours HOUR) can_transfer
       FROM tickets t JOIN orders o ON o.id=t.order_id JOIN events e ON e.id=o.event_id WHERE t.id=? AND t.customer_id=? FOR UPDATE`, [ticketId, customerId])) as unknown as [R[]];
    if (!t || t.voided || t.checked_in_at) return { ok: false, error: "NOT_ELIGIBLE" };
    if (!t.can_transfer) return { ok: false, error: "TOO_LATE" };
    const digits = id.replace(/[^\d+]/g, "");
    const [rows] = await c.query<R[]>("SELECT id,name FROM customers WHERE active=1 AND (email=? OR (phone<>'' AND phone=?)) LIMIT 1", [id, digits]);
    const to = rows[0];
    if (!to) return { ok: false, error: "RECIPIENT" };
    if (to.id === customerId) return { ok: false, error: "SELF" };
    const [ins] = await c.query<ResultSetHeader>("INSERT INTO tickets (order_id,tier_id,code,tier_name,holder_name,customer_id,seat_label) VALUES (?,?,?,?,?,?,?)", [t.order_id, t.tier_id, genCode(10), t.tier_name, to.name, to.id, t.seat_label ?? null]);
    await c.query("UPDATE tickets SET voided=1 WHERE id=?", [t.id]);
    await c.query("INSERT INTO ticket_transfers (ticket_id,new_ticket_id,from_customer,to_customer) VALUES (?,?,?,?)", [t.id, ins.insertId, customerId, to.id]);
    return { ok: true, to: to.name };
  });
}

// بيضيف رصيد الشحن الأونلاين مرة واحدة بس (idempotent)
export async function creditTopup(code: string): Promise<boolean> {
  return withTx(async (c) => {
    const [[t]] = (await c.query<R[]>("SELECT * FROM topups WHERE code=? FOR UPDATE", [code])) as unknown as [R[]];
    if (!t || t.status === "paid") return false;
    await c.query("UPDATE topups SET status='paid', paid_at=NOW() WHERE id=?", [t.id]);
    await lockCustomer(c, t.customer_id);
    await walletTx(c, t.customer_id, "topup", Number(t.amount), null, `Online top-up ${code}`);
    return true;
  });
}
