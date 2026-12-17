import { createHmac, timingSafeEqual } from "node:crypto";
import type { Pool, PoolConnection, RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { db, one, q, run } from "./db";
import { secret } from "./auth";
import { genCode } from "./code";
import { SEAT_TAKEN } from "./seats";
import { awardForOrder, closeOrderTx, lockCustomer, pointsTx, sweepExpired, walletTx, withTx } from "./account";
export { genCode };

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

export type Tier = { inc_keys: string | null; inc_ar: string | null; inc_en: string | null; plan_view: string; plan_weight: number; plan_cols: number; plan_sections: string | null; plan_area: string; sort_order: number; min_guests: number; seat_mode: string; table_pricing: string; stage_kind: string; stage_label: string | null; seated: number; seat_rows: number; seat_cols: number; id: number; name_en: string; name_ar: string | null; desc_en: string | null; desc_ar: string | null; price: number; quantity: number; max_per_order: number; color: string; active: number; taken: number };

export async function getTiers(eventId: number, onlyActive = true): Promise<Tier[]> {
  const rows = await q<R>(`SELECT t.*, ${TAKEN_SQL} taken FROM ticket_tiers t WHERE t.event_id=? ${onlyActive ? "AND t.active=1" : ""} ORDER BY t.sort_order, t.id`, [eventId]);
  return rows.map((r) => ({ ...(r as unknown as Tier), price: Number(r.price) }));
}
export const remaining = (t: Pick<Tier, "quantity" | "taken">) => (t.quantity > 0 ? Math.max(0, t.quantity - t.taken) : null);

export async function issueTickets(ex: Ex, orderId: number, holder: string) {
  const [[has]] = (await ex.query<R[]>("SELECT COUNT(*) c FROM tickets WHERE order_id=?", [orderId])) as unknown as [R[]];
  if (has.c > 0) return;
  const [items] = await ex.query<R[]>("SELECT oi.tier_id,oi.tier_name,oi.qty,t.table_pricing FROM order_items oi JOIN ticket_tiers t ON t.id=oi.tier_id WHERE oi.order_id=?", [orderId]);
  const [[ord]] = (await ex.query<R[]>("SELECT customer_id FROM orders WHERE id=?", [orderId])) as unknown as [R[]];
  for (const it of items) {
    const [seats] = await ex.query<R[]>("SELECT s.label FROM order_seats os JOIN seats s ON s.id=os.seat_id WHERE os.order_id=? AND s.tier_id=? ORDER BY s.row_no,s.col_no", [orderId, it.tier_id]);
    // حجز طاولة كاملة: تذكرة لكل كرسي على الطاولة
    const n = it.table_pricing !== "person" && seats.length ? seats.length : it.qty;
    for (let i = 0; i < n; i++) {
      await ex.query("INSERT INTO tickets (order_id,tier_id,code,tier_name,holder_name,customer_id,seat_label) VALUES (?,?,?,?,?,?,?)", [orderId, it.tier_id, genCode(10), it.tier_name, holder, ord?.customer_id ?? null, seats[i]?.label ?? null]);
    }
  }
}

export type OrderInput = { slug: string; locale: "ar" | "en"; items: { tierId: number; qty: number; seatIds?: number[] }[]; name: string; email: string; phone: string; method: string; honeypot?: string; customerId?: number | null; usePoints?: boolean };
export type OrderResult = { error: string } | { code: string; online: boolean; status: string };

export async function createOrder(inp: OrderInput): Promise<OrderResult> {
  if (inp.honeypot) return { error: "INVALID" };
  const name = inp.name.trim().slice(0, 160), email = inp.email.trim().toLowerCase().slice(0, 190), phone = inp.phone.replace(/[^\d+]/g, "").slice(0, 30);
  if (!name || !/^\S+@\S+\.\S+$/.test(email) || phone.length < 8) return { error: "INVALID" };
  const items = inp.items.map((i) => ({ ...i, seatIds: Array.isArray(i.seatIds) ? [...new Set(i.seatIds.map(Number).filter(Number.isInteger))] : undefined })).filter((i) => Number.isInteger(i.tierId) && Number.isInteger(i.qty) && (i.qty > 0 || (i.seatIds?.length ?? 0) > 0));
  if (!items.length) return { error: "EMPTY" };
  if (new Set(items.map((i) => i.tierId)).size !== items.length) return { error: "INVALID" }; // فئة مكررة = محاولة تخطي الحد الأقصى
  const allSeats = items.flatMap((i) => i.seatIds ?? []);
  if (new Set(allSeats).size !== allSeats.length) return { error: "INVALID" };
  if (items.some((i) => i.qty > 200)) return { error: "LIMIT" };

  await sweepExpired();
  const recent = await one<{ c: number }>("SELECT COUNT(*) c FROM orders WHERE email=? AND status='pending' AND created_at > NOW() - INTERVAL 1 HOUR", [email]);
  if ((recent?.c ?? 0) >= 3) return { error: "TOO_MANY" };

  const ev = await one<R>("SELECT * FROM events WHERE slug=? AND status='published'", [inp.slug]);
  if (!ev || !["manual", "online"].includes(ev.booking_mode)) return { error: "CLOSED" };
  const win = await one<{ ok: number }>("SELECT (? IS NULL OR ?<=NOW()) AND (? IS NULL OR ?>=NOW()) ok", [ev.sales_start, ev.sales_start, ev.sales_end, ev.sales_end]);
  if (!win?.ok) return { error: "CLOSED" };
  const methods = String(ev.payment_methods || "").split(",").filter(Boolean);
  const useBalance = inp.method === "balance" && Number(ev.allow_balance ?? 1) === 1;
  if (inp.method === "balance" && !useBalance) return { error: "METHOD" };
  if (useBalance ? !inp.customerId : !methods.includes(inp.method)) return { error: useBalance ? "LOGIN" : "METHOD" };

  const hours = inp.method === "fawaterk" ? 1 : await holdHours();
  return withTx(async (conn): Promise<OrderResult> => {
    const ids = items.map((i) => i.tierId);
    const [tiers] = await conn.query<R[]>(`SELECT t.*, ${TAKEN_SQL} taken FROM ticket_tiers t WHERE t.id IN (?) AND t.event_id=? AND t.active=1 FOR UPDATE`, [ids, ev.id]);
    if (tiers.length !== new Set(ids).size) return { error: "INVALID" };
    let subtotal = 0, qty = 0;
    const seatPicks: { seatId: number }[] = [];
    for (const it of items) {
      const tier = tiers.find((x) => x.id === it.tierId)!;
      let seatCount = 0;
      if (tier.seated) {
        const ids = it.seatIds ?? [];
        if (!ids.length) return { error: "SEATS" };
        const [ok] = await conn.query<R[]>(`SELECT s.id,s.row_no FROM seats s WHERE s.id IN (?) AND s.tier_id=? AND s.blocked=0 AND NOT ${SEAT_TAKEN}`, [ids, tier.id]);
        if (ok.length !== ids.length) return { error: "SEAT_TAKEN" };
        ids.forEach((seatId) => seatPicks.push({ seatId }));
        seatCount = ids.length;
        if (tier.table_pricing !== "person") {
          // سعر للطاولة كلها: لازم كل كراسي الطاولة (المفتوحة) تتحجز مع بعض
          const tbls = [...new Set(ok.map((x) => Number(x.row_no)))];
          const [all] = await conn.query<R[]>("SELECT row_no,COUNT(*) c FROM seats WHERE tier_id=? AND blocked=0 AND row_no IN (?) GROUP BY row_no", [tier.id, tbls]);
          if (all.some((x) => ok.filter((o) => Number(o.row_no) === Number(x.row_no)).length !== Number(x.c))) return { error: "TABLE_FULL" };
          it.qty = tbls.length;
        } else {
          it.qty = ids.length;
          // سعر للفرد مع حد أدنى للأفراد: كل تربيزة لازم تتحجز بالحد الأدنى (أو المتبقي منها لو أقل)
          const minG = Number(tier.min_guests) || 0;
          if (minG > 0 && tier.seat_mode !== "rows") {
            const tbls = [...new Set(ok.map((x) => Number(x.row_no)))];
            const [fr] = await conn.query<R[]>(`SELECT s.row_no,COUNT(*) c FROM seats s WHERE s.tier_id=? AND s.blocked=0 AND NOT ${SEAT_TAKEN} AND s.row_no IN (?) GROUP BY s.row_no`, [tier.id, tbls]);
            for (const f of fr) if (ok.filter((o) => Number(o.row_no) === Number(f.row_no)).length < Math.min(minG, Number(f.c))) return { error: "MIN_GUESTS" };
          }
        }
      }
      if (it.qty > tier.max_per_order) return { error: "LIMIT" };
      if (!tier.seated && tier.quantity > 0 && it.qty > tier.quantity - Number(tier.taken)) return { error: "SOLD_OUT" };
      subtotal += Number(tier.price) * it.qty; qty += tier.seated ? seatCount : it.qty;
    }
    const fee = Number(ev.fee_per_ticket) * qty;
    let cust: R | undefined, discount = 0, pointsUsed = 0;
    if (inp.customerId) {
      cust = await lockCustomer(conn, inp.customerId);
      if (!cust || !cust.active) return { error: "LOGIN" };
      if (inp.usePoints) { pointsUsed = Math.min(Number(cust.points), Math.floor(subtotal * 0.5)); discount = pointsUsed; }
    }
    const total = subtotal + fee - discount;
    if (useBalance && Number(cust!.balance) < total) return { error: "BALANCE" };
    const paidNow = total === 0 || useBalance;
    const code = genCode(12);
    const [res] = await conn.query<ResultSetHeader>(
      `INSERT INTO orders (code,event_id,name,email,phone,payment_method,status,qty,subtotal,fee,total,locale,hold_expires_at,paid_at,customer_id,discount,points_used)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?, NOW() + INTERVAL ? HOUR, ?, ?,?,?)`,
      [code, ev.id, name, email, phone, inp.method, paidNow ? "paid" : "pending", qty, subtotal, fee, total, inp.locale, hours, paidNow ? new Date() : null, cust?.id ?? null, discount, pointsUsed]);
    for (const it of items) {
      const tier = tiers.find((x) => x.id === it.tierId)!;
      await conn.query("INSERT INTO order_items (order_id,tier_id,tier_name,qty,unit_price) VALUES (?,?,?,?,?)", [res.insertId, tier.id, tier.name_en, it.qty, tier.price]);
    }
    for (const sp of seatPicks) await conn.query("INSERT INTO order_seats (order_id,seat_id) VALUES (?,?)", [res.insertId, sp.seatId]);
    if (cust && pointsUsed > 0) await pointsTx(conn, cust.id, -pointsUsed, "redeem", res.insertId);
    if (useBalance && total > 0) await walletTx(conn, cust!.id, "purchase", -total, res.insertId, `Tickets: ${ev.title_en}`);
    if (paidNow) { await issueTickets(conn, res.insertId, name); await awardForOrder(conn, res.insertId); }
    return { code, online: inp.method === "fawaterk" && !paidNow, status: paidNow ? "paid" : "pending" };
  });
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
    await conn.query("UPDATE tickets SET voided=0 WHERE order_id=? AND id NOT IN (SELECT ticket_id FROM ticket_transfers)", [orderId]);
    await awardForOrder(conn, orderId);
    await conn.commit();
    return { ok: true };
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}

export async function closeOrder(orderId: number, status: "cancelled" | "refunded") {
  await withTx((c) => closeOrderTx(c, orderId, status, 0, ""));
}
// استرداد لمحفظة العميل (الأدمن): full=true يرجّع كل المبلغ شامل الرسوم (مثلاً الفعالية اتلغت)
export async function refundToWallet(orderId: number, full: boolean): Promise<{ ok: boolean; error?: string; amount?: number }> {
  return withTx(async (c) => {
    const [[o]] = (await c.query<R[]>("SELECT * FROM orders WHERE id=? FOR UPDATE", [orderId])) as unknown as [R[]];
    if (!o || o.status !== "paid") return { ok: false, error: "NOT_PAID" };
    if (!o.customer_id) return { ok: false, error: "NO_CUSTOMER" };
    const amount = full ? Number(o.total) : Math.max(0, Number(o.total) - Number(o.fee));
    await closeOrderTx(c, orderId, "refunded", amount, full ? "Full refund to wallet (admin)" : "Refund to wallet excl. fee (admin)");
    return { ok: true, amount };
  });
}

export type CheckInResult = { state: "ok" | "used" | "void" | "invalid"; ticket?: { code: string; tier_name: string; holder_name: string; event: string; checked_in_at?: string; seat?: string | null }; card?: { name: string; remaining: number } | { unknown: true } };
export async function checkIn(input: string, markUsed = true): Promise<CheckInResult> {
  const p = parseTicket(input);
  if (!p.valid || !p.code) return { state: "invalid" };
  const t = await one<R>("SELECT t.*, e.title_en event FROM tickets t JOIN orders o ON o.id=t.order_id JOIN events e ON e.id=o.event_id WHERE t.code=?", [p.code]);
  if (!t) return { state: "invalid" };
  const info = { code: t.code, tier_name: t.tier_name, holder_name: t.holder_name, event: t.event, checked_in_at: t.checked_in_at ?? undefined, seat: t.seat_label ?? null };
  if (t.voided) return { state: "void", ticket: info };
  if (t.checked_in_at) return { state: "used", ticket: info };
  if (markUsed) await run("UPDATE tickets SET checked_in_at=NOW() WHERE id=? AND checked_in_at IS NULL", [t.id]);
  return { state: "ok", ticket: info };
}

// بيع كاش من الشباك: بدون رسوم، مدفوع فوراً، ومن غير شروط نافذة البيع
export async function createBoxOffice(inp: { eventId: number; items: { tierId: number; qty: number }[]; name: string; phone: string; cardUid?: string }): Promise<{ error: string } | { id: number; code: string }> {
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
      if (tier.seated) { await conn.rollback(); return { error: "SEATED" }; }
      if (tier.quantity > 0 && it.qty > tier.quantity - Number(tier.taken)) { await conn.rollback(); return { error: "SOLD_OUT" }; }
      subtotal += Number(tier.price) * it.qty; qty += it.qty;
    }
    // دفع من محفظة عميل بكارت NFC
    let cust: R | undefined;
    const uid = normUid(inp.cardUid ?? "");
    if (uid) {
      const [[c0]] = (await conn.query<R[]>("SELECT id FROM customers WHERE nfc_uid=? AND active=1", [uid])) as unknown as [R[]];
      if (!c0) { await conn.rollback(); return { error: "CARD" }; }
      cust = await lockCustomer(conn, c0.id);
      if (!cust || Number(cust.balance) < subtotal) { await conn.rollback(); return { error: "BALANCE" }; }
    }
    const code = genCode(12), holder = cust ? String(cust.name) : inp.name.trim().slice(0, 160) || "Box Office";
    const [res] = await conn.query<ResultSetHeader>(
      `INSERT INTO orders (code,event_id,name,email,phone,payment_method,status,qty,subtotal,fee,total,locale,hold_expires_at,paid_at,source,customer_id)
       VALUES (?,?,?,?,?,?,'paid',?,?,0,?,'en',NOW(),NOW(),'box_office',?)`, [code, inp.eventId, holder, cust ? String(cust.email) : "", cust ? String(cust.phone || "-") : inp.phone.slice(0, 60) || "-", cust ? "balance" : "cash", qty, subtotal, subtotal, cust?.id ?? null]);
    for (const it of items) {
      const tier = tiers.find((x) => x.id === it.tierId)!;
      await conn.query("INSERT INTO order_items (order_id,tier_id,tier_name,qty,unit_price) VALUES (?,?,?,?,?)", [res.insertId, tier.id, tier.name_en, it.qty, tier.price]);
    }
    if (cust && subtotal > 0) await walletTx(conn, cust.id, "purchase", -subtotal, res.insertId, "Box office (NFC card)");
    await issueTickets(conn, res.insertId, holder);
    if (cust) await awardForOrder(conn, res.insertId);
    await conn.commit();
    return { id: res.insertId, code };
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}

export const normUid = (v: string) => v.replace(/[^0-9a-fA-F]/g, "").toUpperCase();
// دخول بكارت NFC: بنلاقي أقرب تذكرة صالحة لصاحب الكارت (فعالية خلال ±يوم) وندخّلها. كل لمسة = تذكرة واحدة.
export async function checkInByCard(rawUid: string): Promise<CheckInResult> {
  const uid = normUid(rawUid);
  if (uid.length < 8 || uid.length > 20) return { state: "invalid" };
  const cust = await one<R>("SELECT id,name FROM customers WHERE nfc_uid=? AND active=1", [uid]);
  if (!cust) return { state: "invalid", card: { unknown: true } };
  const base = `FROM tickets t JOIN orders o ON o.id=t.order_id JOIN events e ON e.id=o.event_id WHERE t.customer_id=? AND t.voided=0 AND o.status='paid' AND e.starts_at BETWEEN NOW() - INTERVAL 1 DAY AND NOW() + INTERVAL 1 DAY`;
  const tk = await one<R>(`SELECT t.code ${base} AND t.checked_in_at IS NULL ORDER BY e.starts_at, t.id LIMIT 1`, [cust.id]);
  if (!tk) {
    const used = await one<R>(`SELECT t.code ${base} AND t.checked_in_at IS NOT NULL ORDER BY t.checked_in_at DESC LIMIT 1`, [cust.id]);
    if (!used) return { state: "invalid", card: { name: cust.name, remaining: 0 } };
    return { ...(await checkIn(qrPayload(used.code), false)), card: { name: cust.name, remaining: 0 } };
  }
  const res = await checkIn(qrPayload(tk.code), true);
  const left = await one<R>(`SELECT COUNT(*) c ${base} AND t.checked_in_at IS NULL`, [cust.id]);
  return { ...res, card: { name: cust.name, remaining: Number(left?.c ?? 0) } };
}
