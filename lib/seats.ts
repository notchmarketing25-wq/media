import type { Pool, PoolConnection, RowDataPacket } from "mysql2/promise";
import { q } from "./db";

type Ex = Pool | PoolConnection;
export const rowLabel = (n: number): string => { let s = ""; for (let i = n; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s; return s; };
// المقعد محجوز لو فيه طلب مدفوع أو معلّق (مدة الحجز لسه سارية)
export const SEAT_TAKEN = `EXISTS (SELECT 1 FROM order_seats os JOIN orders o ON o.id=os.order_id WHERE os.seat_id=s.id AND (o.status='paid' OR (o.status='pending' AND o.hold_expires_at>NOW())))`;

export type Seat = { id: number; label: string; row: number; col: number; taken: boolean; blocked: boolean };
export async function getSeats(tierId: number): Promise<Seat[]> {
  const r = await q<RowDataPacket>(`SELECT s.id,s.label,s.row_no,s.col_no,s.blocked,(${SEAT_TAKEN}) taken FROM seats s WHERE s.tier_id=? ORDER BY s.row_no,s.col_no`, [tierId]);
  return r.map((x) => ({ id: x.id, label: x.label, row: x.row_no, col: x.col_no, taken: !!x.taken, blocked: !!x.blocked }));
}

// بيبني/يعدّل مقاعد الفئة حسب (صفوف × أعمدة). بيرجّع false لو فيه مقاعد محجوزة خارج الأبعاد الجديدة.
export async function syncSeats(ex: Ex, eventId: number, tierId: number, rows: number, cols: number, mode = "rows"): Promise<boolean> {
  const [booked] = await ex.query<RowDataPacket[]>(`SELECT 1 FROM seats s JOIN order_seats os ON os.seat_id=s.id JOIN orders o ON o.id=os.order_id WHERE s.tier_id=? AND (s.row_no>? OR s.col_no>?) AND o.status IN ('paid','pending') LIMIT 1`, [tierId, rows, cols]);
  if (booked.length) return false;
  await ex.query("DELETE s FROM seats s WHERE s.tier_id=? AND (s.row_no>? OR s.col_no>?) AND NOT EXISTS (SELECT 1 FROM order_seats os WHERE os.seat_id=s.id)", [tierId, rows, cols]);
  const vals: (string | number)[][] = [];
  for (let r = 1; r <= rows; r++) for (let c = 1; c <= cols; c++) vals.push([eventId, tierId, mode === "rows" ? `${rowLabel(r)}${c}` : `T${r}-${c}`, r, c]);
  for (let i = 0; i < vals.length; i += 500) await ex.query("INSERT IGNORE INTO seats (event_id,tier_id,label,row_no,col_no) VALUES ?", [vals.slice(i, i + 500)]);
  return true;
}
