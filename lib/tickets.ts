import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { db, one, q, run } from "./db";
import { secret } from "./auth";

const ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const genCode = (n: number) => Array.from(randomBytes(n), (b) => ALPHA[b % ALPHA.length]).join("");
const sig = (code: string) => createHmac("sha256", secret()).update(code).digest("hex").slice(0, 8).toUpperCase();
export const qrPayload = (code: string) => `${code}.${sig(code)}`;
export function parseTicket(input: string): { code: string; signed: boolean; valid: boolean } {
  const [code, s] = input.trim().toUpperCase().split(".");
  if (!s) return { code, signed: false, valid: true };
  const a = Buffer.from(s), b = Buffer.from(sig(code));
  return { code, signed: true, valid: a.length === b.length && timingSafeEqual(a, b) };
}

type Ex = Pool | PoolConnection;
type R = RowDataPacket;

export async function holdHours(): Promise<number> {
  const r = await one<{ v: string }>("SELECT v FROM settings WHERE k='hold_hours'");
  const n = Number(r?.v);
  return n > 0 ? n : 24;
}

// المحجوز = مدفوع + معلّق لسه الحجز بتاعه ما خلصش
export const TAKEN_SQL = `COALESCE((SELECT SUM(oi.qty) FROM order_items oi JOIN orders o ON o.id=oi.order_id
  WHERE oi.tier_id=t.id AND (o.status='paid' OR (o.status='pending' AND o.hold_expires_at>NOW()))),0)`;

export type Tier = { id: number; name_en: string; name_ar: string | null; desc_en: string | null; desc_ar: string | null; price: number; quantity: number; max_per_order: number; color: string; active: number; taken: number };

export async function getTiers(eventId: number, onlyActive = true): Promise<Tier[]> {
  const rows = await q<R>(`SELECT t.*, ${TAKEN_SQL} taken FROM ticket_tiers t WHERE t.event_id=? ${onlyActive ? "AND t.active=1" : ""} ORDER BY t.sort_order, t.id`, [eventId]);
  return rows.map((r) => ({ ...(r as unknown as Tier), price: Number(r.price) }));
}
export const remaining = (t: Pick<Tier, "quantity" | "taken">) => (t.quantity > 0 ? Math.max(0, t.quantity - t.taken) : null);

export async function issueTickets(ex: Ex, orderId: number, holder: string) {
  const [[has]] = (await ex.query<R[]>("SELECT COUNT(*) c FROM tickets WHERE order_id=?", [orderId])) as unknown as [R[]];
  if (has.c > 0) return;
  const [items] = await ex.query<R[]>("SELECT tier_id,tier_name,qty FROM order_items WHERE order_id=?", [orderId]);
  for (const it of items) for (let i = 0; i < it.qty; i++) {
    await ex.query("INSERT INTO tickets (order_id,tier_id,code,tier_name,holder_name) VALUES (?,?,?,?,?)", [orderId, it.tier_id, genCode(10), it.tier_name, holder]);
  }
}

export type OrderInput = { slug: string; locale: "ar" | "en"; items: { tierId: number; qty: number }[]; name: string; email: string; phone: string; method: string; honeypot?: string };
export type OrderResult = { error: string } | { code: string; online: boolean; status: string };

export async function createOrder(inp: OrderInput): Promise<OrderResult> {
  if (inp.honeypot) return { error: "INVALID" };
  const name = inp.name.trim().slice(0, 160), email = inp.email.trim().toLowerCase().slice(0, 190), phone = inp.phone.replace(/[^\d+]/g, "").slice(0, 30);
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || phone.length < 8) return { error: "INVALID" };
  const items = inp.items.filter((i) => Number.isInteger(i.tierId) && Number.isInteger(i.qty) && i.qty > 0);
  if (!items.length) return { error: "EMPTY" };

  await run("UPDATE orders SET status='expired' WHERE status='pending' AND hold_expires_at < NOW()");
  const recent = await one<{ c: number }>("SELECT COUNT(*) c FROM orders WHERE email=? AND status='pending' AND created_at > NOW() - INTERVAL 1 HOUR", [email]);
  if ((recent?.c ?? 0) >= 3) return { error: "TOO_MANY" };

  const ev = await one<R>("SELECT * FROM events WHERE slug=? AND status='published'", [inp.slug]);
  if (!ev || !["manual", "online"].includes(ev.booking_mode)) return { error: "CLOSED" };
  const now = Date.now();
  const t = (s: string | null) => (s ? new Date(s.replace(" ", "T") + "Z").getTime() : null);
  void t; // التواريخ بتتقارن في SQL تحت
  const win = await one<{ ok: number }>("SELECT (? IS NULL OR ?<=NOW()) AND (? IS NULL OR ?>=NOW()) ok", [ev.sales_start, ev.sales_start, ev.sales_end, ev.sales_end]);
  void now;
  if (!win?.ok) return { error: "CLOSED" };
  const methods = String(ev.payment_methods || "").split(",").filter(Boolean);
  if (!methods.includes(inp.method)) return { error: "METHOD" };

  const hours = inp.method === "fawaterk" ? 1 : await holdHours();
  const pool = await db();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const ids = items.map((i) => i.tierId);
    const [tiers] = await conn.query<R[]>(`SELECT t.*, ${TAKEN_SQL} taken FROM ticket_tiers t WHERE t.id IN (?) AND t.event_id=? AND t.active=1 FOR UPDATE`, [ids, ev.id]);
    if (tiers.length !== new Set(ids).size) { await conn.rollback(); return { error: "INVALID" }; }
    let subtotal = 0, qty = 0;
    for (const it of items) {
      const tier = tiers.find((x) => x.id === it.tierId)!;
      if (it.qty > tier.max_per_order) { await conn.rollback(); return { error: "LIMIT" }; }
      if (tier.quantity > 0 && it.qty > tier.quantity - Number(tier.taken)) { await conn.rollback(); return { error: "SOLD_OUT" }; }
      subtotal += Number(tier.price) * it.qty; qty += it.qty;
    }
    const fee = Number(ev.fee_per_ticket) * qty, total = subtotal + fee;
    const code = genCode(12);
    const [res] = await conn.query<ResultSetHeader>(
      `INSERT INTO orders (code,event_id,name,email,phone,payment_method,status,qty,subtotal,fee,total,locale,hold_expires_at,paid_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?, NOW() + INTERVAL ? HOUR, ?)`,
      [code, ev.id, name, email, phone, inp.method, total === 0 ? "paid" : "pending", qty, subtotal, fee, total, inp.locale, hours, total === 0 ? new Date() : null]);
    for (const it of items) {
      const tier = tiers.find((x) => x.id === it.tierId)!;
      await conn.query("INSERT INTO order_items (order_id,tier_id,tier_name,qty,unit_price) VALUES (?,?,?,?,?)", [res.insertId, tier.id, tier.name_en, it.qty, tier.price]);
    }
    if (total === 0) await issueTickets(conn, res.insertId, name);
    await conn.commit();
    return { code, online: inp.method === "fawaterk" && total > 0, status: total === 0 ? "paid" : "pending" };
  } catch (e) {
    await conn.rollback(); throw e;
  } finally { conn.release(); }
}

// تأكيد الدفع (من الأدمن أو من webhook). force=true لو الفلوس اتدفعت فعلاً.
export async function markPaid(orderId: number, opts: { force?: boolean; note?: string } = {}): Promise<{ ok: boolean; error?: string }> {
  const pool = await db();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[o]] = (await conn.query<R[]>("SELECT * FROM orders WHERE id=? FOR UPDATE", [orderId])) as unknown as [R[]];
    if (!o) { await conn.rollback(); return { ok: false, error: "NOT_FOUND" }; }
    if (o.status === "paid") { await conn.rollback(); return { ok: true }; }
    const stale = o.status !== "pending" || new Date(String(o.hold_expires_at).replace(" ", "T") + "Z").getTime() < Date.now() - 0;
    if (stale && !opts.force) {
      const [items] = await conn.query<R[]>("SELECT tier_id,qty FROM order_items WHERE order_id=?", [orderId]);
      for (const it of items) {
        const [[t]] = (await conn.query<R[]>(`SELECT t.quantity, ${TAKEN_SQL} taken FROM ticket_tiers t WHERE t.id=? FOR UPDATE`, [it.tier_id])) as unknown as [R[]];
        // لو الطلب نفسه لسه محسوب ضمن المحجوز نخصمه
        const [[self]] = (await conn.query<R[]>("SELECT COALESCE(SUM(oi.qty),0) s FROM order_items oi JOIN orders o ON o.id=oi.order_id WHERE o.id=? AND oi.tier_id=? AND o.status='pending' AND o.hold_expires_at>NOW()", [orderId, it.tier_id])) as unknown as [R[]];
        if (t.quantity > 0 && t.quantity - (Number(t.taken) - Number(self.s)) < it.qty) { await conn.rollback(); return { ok: false, error: "NO_STOCK" }; }
      }
    }
    await conn.query("UPDATE orders SET status='paid', paid_at=NOW(), note=CONCAT(COALESCE(note,''), ?) WHERE id=?", [opts.note ? `\n${opts.note}` : "", orderId]);
    await issueTickets(conn, orderId, o.name);
    await conn.query("UPDATE tickets SET voided=0 WHERE order_id=?", [orderId]);
    await conn.commit();
    return { ok: true };
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}

export async function closeOrder(orderId: number, status: "cancelled" | "refunded") {
  await run("UPDATE orders SET status=? WHERE id=?", [status, orderId]);
  await run("UPDATE tickets SET voided=1 WHERE order_id=?", [orderId]);
}

export type CheckInResult = { state: "ok" | "used" | "void" | "invalid"; ticket?: { code: string; tier_name: string; holder_name: string; event: string; checked_in_at?: string } };
export async function checkIn(input: string, markUsed = true): Promise<CheckInResult> {
  const p = parseTicket(input);
  if (!p.valid || !p.code) return { state: "invalid" };
  const t = await one<R>("SELECT t.*, e.title_en event FROM tickets t JOIN orders o ON o.id=t.order_id JOIN events e ON e.id=o.event_id WHERE t.code=?", [p.code]);
  if (!t) return { state: "invalid" };
  const info = { code: t.code, tier_name: t.tier_name, holder_name: t.holder_name, event: t.event, checked_in_at: t.checked_in_at ?? undefined };
  if (t.voided) return { state: "void", ticket: info };
  if (t.checked_in_at) return { state: "used", ticket: info };
  if (markUsed) await run("UPDATE tickets SET checked_in_at=NOW() WHERE id=? AND checked_in_at IS NULL", [t.id]);
  return { state: "ok", ticket: info };
}

// بيع كاش من الشباك: بدون رسوم، مدفوع فوراً، ومن غير شروط نافذة البيع
export async function createBoxOffice(inp: { eventId: number; items: { tierId: number; qty: number }[]; name: string; phone: string }): Promise<{ error: string } | { id: number; code: string }> {
  const items = inp.items.filter((i) => Number.isInteger(i.tierId) && Number.isInteger(i.qty) && i.qty > 0);
  if (!items.length) return { error: "EMPTY" };
  const pool = await db();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [tiers] = await conn.query<R[]>(`SELECT t.*, ${TAKEN_SQL} taken FROM ticket_tiers t WHERE t.id IN (?) AND t.event_id=? AND t.active=1 FOR UPDATE`, [items.map((i) => i.tierId), inp.eventId]);
    if (tiers.length !== new Set(items.map((i) => i.tierId)).size) { await conn.rollback(); return { error: "INVALID" }; }
    let subtotal = 0, qty = 0;
    for (const it of items) {
      const tier = tiers.find((x) => x.id === it.tierId)!;
      if (tier.quantity > 0 && it.qty > tier.quantity - Number(tier.taken)) { await conn.rollback(); return { error: "SOLD_OUT" }; }
      subtotal += Number(tier.price) * it.qty; qty += it.qty;
    }
    const code = genCode(12), holder = inp.name.trim().slice(0, 160) || "Box Office";
    const [res] = await conn.query<ResultSetHeader>(
      `INSERT INTO orders (code,event_id,name,email,phone,payment_method,status,qty,subtotal,fee,total,locale,hold_expires_at,paid_at,source)
       VALUES (?,?,?,?,?,'cash','paid',?,?,0,?,'en',NOW(),NOW(),'box_office')`, [code, inp.eventId, holder, "", inp.phone.slice(0, 60) || "-", qty, subtotal, subtotal]);
    for (const it of items) {
      const tier = tiers.find((x) => x.id === it.tierId)!;
      await conn.query("INSERT INTO order_items (order_id,tier_id,tier_name,qty,unit_price) VALUES (?,?,?,?,?)", [res.insertId, tier.id, tier.name_en, it.qty, tier.price]);
    }
    await issueTickets(conn, res.insertId, holder);
    await conn.commit();
    return { id: res.insertId, code };
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}
