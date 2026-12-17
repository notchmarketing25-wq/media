"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, one, run } from "@/lib/db";
import { endSession, log, requireUser, startSession } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { resources } from "@/lib/resources";
import { genCode } from "@/lib/tickets";
import { lockCustomer, pointsTx, walletTx, withTx } from "@/lib/account";
import { checkIn, checkInByCard, normUid, closeOrder, createBoxOffice, markPaid, refundToWallet, type CheckInResult } from "@/lib/tickets";

type St = { error?: string; ok?: string } | null;
const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
const attempts = new Map<string, { n: number; t: number }>();
import { deliverOrder, scheduleDelivery } from "@/lib/deliver";
import { siteOrigin } from "@/lib/origin";
import { syncSeats } from "@/lib/seats";
import { captchaOk } from "@/lib/captcha";
import { FLAG_KEYS, SECRET_KEYS, TEXT_KEYS } from "@/lib/cfg";
const SETTING_KEYS = ["loyalty_earn_pct", "hold_hours", "site_name", "whatsapp", "email", "instagram", "facebook", "tiktok", "x", "youtube"];

export async function login(_: unknown, fd: FormData): Promise<St> {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const pass = String(fd.get("password") || "");
  const rec = attempts.get(email);
  if (rec && rec.n >= 5 && Date.now() - rec.t < 15 * 60_000) return { error: "محاولات كتير. جرّب بعد 15 دقيقة." };
  const u = await one<{ id: number; password_hash: string }>("SELECT id,password_hash FROM users WHERE email=? AND active=1", [email]);
  if (!u || !(await verifyPassword(pass, u.password_hash))) {
    attempts.set(email, { n: (rec?.n ?? 0) + 1, t: Date.now() });
    return { error: "الإيميل أو كلمة السر غلط" };
  }
  attempts.delete(email);
  await startSession(u.id);
  redirect("/admin");
}
export async function logout() { await endSession(); redirect("/admin/login"); }

export async function saveRecord(key: string, id: number | null, _prev: unknown, fd: FormData): Promise<St> {
  const user = await requireUser();
  const r = resources[key];
  if (!r) throw new Error("unknown resource");
  const cols: string[] = [], vals: unknown[] = [];
  for (const f of r.fields) {
    let v: unknown;
    const raw = fd.get(f.name);
    if (f.type === "checkbox") v = raw ? 1 : 0;
    else if (f.type === "number") v = raw === null || raw === "" ? 0 : Number(raw);
    else if (f.type === "datetime") { const s = String(raw ?? ""); v = s ? s.replace("T", " ") + (s.length === 16 ? ":00" : "") : null; }
    else if (f.type === "select" && f.optionsFrom) v = raw ? Number(raw) : null;
    else if (f.type === "multicheck") {
      const all = fd.getAll(f.name).map(String).filter((x) => f.options!.some((o) => o.value === x));
      v = all.length ? all.join(",") : null;
    }
    else v = String(raw ?? "").trim() || null;
    if (f.name === "published_at" && !v) v = new Date().toISOString().slice(0, 19).replace("T", " ");
    if (f.required && (v === null || v === "")) return { error: `الحقل مطلوب: ${f.label}` };
    if ((f.type === "url" || f.type === "image") && typeof v === "string" && !/^(https?:\/\/|\/)/i.test(v)) return { error: `رابط غير صحيح: ${f.label}` };
    if (f.type === "gallery" && v) { try { const a = JSON.parse(String(v)); if (!Array.isArray(a)) throw 0; } catch { return { error: `معرض الصور غير صحيح` }; } }
    if (f.type === "select" && f.options && v && !f.options.some((o) => o.value === v)) return { error: `قيمة غير صحيحة: ${f.label}` };
    cols.push(f.name); vals.push(v);
  }
  if (r.slugFrom) {
    let slug: string;
    const cur = id ? await one<{ slug: string }>(`SELECT slug FROM ${r.table} WHERE id=?`, [id]) : undefined;
    if (cur) slug = cur.slug;
    else {
      const base = slugify(String(vals[cols.indexOf(r.slugFrom)] ?? "")) || `item-${Date.now().toString(36)}`;
      slug = base; let i = 2;
      while (await one(`SELECT id FROM ${r.table} WHERE slug=?`, [slug])) slug = `${base}-${i++}`;
    }
    cols.push("slug"); vals.push(slug);
  }
  if (key === "sponsors" && !id) { cols.push("access_token"); vals.push(genCode(24)); }
  const title = String(vals[cols.indexOf(r.titleField)] ?? "");
  let target = id;
  if (id) {
    await run(`UPDATE ${r.table} SET ${cols.map((c) => `${c}=?`).join(",")} WHERE id=?`, [...vals, id]);
    await log(user, "update", key, id, title);
  } else {
    const res = await run(`INSERT INTO ${r.table} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`, vals);
    await log(user, "create", key, res.insertId, title);
    target = res.insertId;
  }
  revalidatePath("/", "layout");
  redirect(target ? `/admin/${key}/${target}?saved=1` : `/admin/${key}?saved=1`);
}

export async function deleteRecord(key: string, id: number) {
  const user = await requireUser();
  const r = resources[key];
  if (!r) return;
  const row = await one<{ t: string }>(`SELECT ${r.titleField} t FROM ${r.table} WHERE id=?`, [id]);
  if (key === "events") {
    const used = await one<{ c: number }>("SELECT COUNT(*) c FROM orders WHERE event_id=?", [id]);
    if (used && used.c > 0) redirect("/admin/events?err=has_orders");
    await run("DELETE FROM ticket_tiers WHERE event_id=?", [id]);
  }
  if (key === "categories") {
    await run("UPDATE events SET category_id=NULL WHERE category_id=?", [id]);
    await run("UPDATE news SET category_id=NULL WHERE category_id=?", [id]);
  }
  await run(`DELETE FROM ${r.table} WHERE id=?`, [id]);
  await log(user, "delete", key, id, row?.t ?? "");
  revalidatePath("/", "layout");
  redirect(`/admin/${key}?deleted=1`);
}

export async function setStatus(key: string, id: number, status: string) {
  const user = await requireUser();
  const r = resources[key];
  if (!r?.statusField) return;
  const f = r.fields.find((x) => x.name === r.statusField);
  if (!f?.options?.some((o) => o.value === status)) return;
  await run(`UPDATE ${r.table} SET ${r.statusField}=? WHERE id=?`, [status, id]);
  await log(user, "status:" + status, key, id, "");
  revalidatePath("/", "layout");
}

export async function saveSettings(fd: FormData) {
  const user = await requireUser("admin");
  const put = (k: string, v: string) => run("INSERT INTO settings (k,v) VALUES (?,?) ON DUPLICATE KEY UPDATE v=VALUES(v)", [k, v]);
  for (const k of SETTING_KEYS) await put(k, String(fd.get(k) ?? "").trim());
  for (const k of TEXT_KEYS) if (fd.has(k)) { const v = String(fd.get(k) ?? "").trim(); await put(k, k === "ai_model" ? v.toLowerCase().replace(/\s+/g, "-") : v); }
  for (const k of FLAG_KEYS) if (fd.has("f_" + k)) await put(k, fd.get(k) ? "1" : "0");
  for (const k of SECRET_KEYS) { const v = String(fd.get(k) ?? "").trim(); if (v) await put(k, v); if (fd.get("clear_" + k)) await put(k, ""); } // فاضي = سيب القيمة القديمة
  await log(user, "update", "settings", null, "settings");
  revalidatePath("/", "layout");
  redirect("/admin/settings?saved=1");
}

export async function saveUser(id: number | null, _prev: unknown, fd: FormData): Promise<St> {
  const me = await requireUser("admin");
  const name = String(fd.get("name") || "").trim();
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const role = fd.get("role") === "admin" ? "admin" : "editor";
  const active = fd.get("active") ? 1 : 0;
  const pass = String(fd.get("password") || "");
  if (!name || !email) return { error: "الاسم والإيميل مطلوبين" };
  if ((!id || pass) && pass.length < 8) return { error: "كلمة السر لازم 8 حروف على الأقل" };
  if (id === me.id && (role !== "admin" || !active)) return { error: "ما تقدرش تلغي صلاحيتك أو تعطّل حسابك" };
  if (await one("SELECT id FROM users WHERE email=? AND id<>?", [email, id ?? 0])) return { error: "الإيميل مستخدم قبل كده" };
  let uid = id;
  if (id) {
    await run("UPDATE users SET name=?,email=?,role=?,active=? WHERE id=?", [name, email, role, active, id]);
    if (pass) await run("UPDATE users SET password_hash=? WHERE id=?", [await hashPassword(pass), id]);
  } else {
    uid = (await run("INSERT INTO users (name,email,password_hash,role,active) VALUES (?,?,?,?,?)", [name, email, await hashPassword(pass), role, active])).insertId;
  }
  await log(me, id ? "update" : "create", "users", uid, email);
  redirect("/admin/users?saved=1");
}

export async function deleteUser(id: number) {
  const me = await requireUser("admin");
  if (id === me.id) return;
  const u = await one<{ email: string }>("SELECT email FROM users WHERE id=?", [id]);
  await run("DELETE FROM users WHERE id=?", [id]);
  await log(me, "delete", "users", id, u?.email ?? "");
  redirect("/admin/users?deleted=1");
}

export async function changeMyPassword(_: unknown, fd: FormData): Promise<St> {
  const me = await requireUser();
  const cur = String(fd.get("current") || ""), next = String(fd.get("next") || "");
  const u = await one<{ password_hash: string }>("SELECT password_hash FROM users WHERE id=?", [me.id]);
  if (!u || !(await verifyPassword(cur, u.password_hash))) return { error: "كلمة السر الحالية غلط" };
  if (next.length < 8) return { error: "كلمة السر الجديدة لازم 8 حروف على الأقل" };
  await run("UPDATE users SET password_hash=? WHERE id=?", [await hashPassword(next), me.id]);
  return { ok: "تم تغيير كلمة السر" };
}

export async function setLeadStatus(id: number, status: string) {
  const me = await requireUser();
  if (!["new", "contacted", "closed"].includes(status)) return;
  await run("UPDATE leads SET status=? WHERE id=?", [status, id]);
  await log(me, "status:" + status, "leads", id, "");
  revalidatePath("/admin/leads");
}
export async function deleteLead(id: number) {
  const me = await requireUser();
  await run("DELETE FROM leads WHERE id=?", [id]);
  await log(me, "delete", "leads", id, "");
  revalidatePath("/admin/leads");
}

export async function submitLead(_: unknown, fd: FormData): Promise<{ ok?: boolean; error?: boolean }> {
  if (String(fd.get("website") || "")) return { ok: true }; // honeypot
  if (!(await captchaOk(fd))) return { error: true };
  const name = String(fd.get("name") || "").trim().slice(0, 160);
  const phone = String(fd.get("phone") || "").trim().slice(0, 60);
  const message = String(fd.get("message") || "").trim().slice(0, 2000);
  if (!name || !phone) return { error: true };
  await run("INSERT INTO leads (name,phone,message) VALUES (?,?,?)", [name, phone, message]);
  return { ok: true };
}

// ===== فئات التذاكر =====
export async function saveTier(eventId: number, tierId: number | null, fd: FormData) {
  const me = await requireUser();
  const name = String(fd.get("name_en") || "").trim();
  if (!name) redirect(`/admin/events/${eventId}?err=tier_name#tiers`);
  const num = (k: string, d = 0) => { const n = Number(fd.get(k)); return Number.isFinite(n) && n >= 0 ? n : d; };
  const color = /^#[0-9a-f]{6}$/i.test(String(fd.get("color"))) ? String(fd.get("color")) : "#1D6CFF";
  const seated = fd.get("seated") ? 1 : 0, rows = Math.min(60, Math.floor(num("seat_rows"))), cols = Math.min(80, Math.floor(num("seat_cols")));
  if (seated && (rows < 1 || cols < 1)) redirect(`/admin/events/${eventId}?err=seat_dims#tiers`);
  const seatMode = ["rows", "tables", "lounge"].includes(String(fd.get("seat_mode"))) ? String(fd.get("seat_mode")) : "rows";
  const pricing = seatMode !== "rows" && ["person", "table", "minimum"].includes(String(fd.get("table_pricing"))) ? String(fd.get("table_pricing")) : "person";
  const stageKind = (["stage", "screen", "pitch", "runway", "custom", "none"].includes(String(fd.get("stage_kind"))) ? String(fd.get("stage_kind")) : "stage");
  const minGuests = Math.min(50, Math.floor(num("min_guests")));
  const planCols = Math.min(10, Math.floor(num("plan_cols")));
  const incKeys = fd.getAll("inc").map(String).filter((k) => /^[a-z]{2,12}$/.test(k)).join(",") || null;
  const incAr = String(fd.get("inc_ar") || "").trim().slice(0, 600) || null, incEn = String(fd.get("inc_en") || "").trim().slice(0, 600) || null;
  const planView = String(fd.get("plan_view")) === "list" ? "list" : "map";
  const stageLabel = String(fd.get("stage_label") || "").trim().slice(0, 50) || null;
  const vals = [name.slice(0, 160), String(fd.get("name_ar") || "").trim() || null, String(fd.get("desc_en") || "").trim() || null, String(fd.get("desc_ar") || "").trim() || null,
    num("price"), seated ? rows * cols : Math.floor(num("quantity")), Math.max(1, Math.floor(num("max_per_order", 10))), color, Math.floor(num("sort_order")), fd.get("active") ? 1 : 0];
  let tid = tierId;
  if (tierId) {
    if (seated) {
      const old = await one<{ seat_rows: number; seat_cols: number; seat_mode: string; seated: number }>("SELECT seat_rows,seat_cols,seat_mode,seated FROM ticket_tiers WHERE id=? AND event_id=?", [tierId, eventId]);
      const pool = await db();
      if (old && old.seated && (old.seat_mode === "rows") !== (seatMode === "rows")) { // تغيير شكل الخريطة: لازم مفيش حجوزات
        if (await one("SELECT 1 FROM seats s JOIN order_seats os ON os.seat_id=s.id JOIN orders o ON o.id=os.order_id WHERE s.tier_id=? AND o.status IN ('paid','pending') LIMIT 1", [tierId])) redirect(`/admin/events/${eventId}?err=seat_booked#tiers`);
        await run("DELETE FROM seats WHERE tier_id=?", [tierId]);
      } else if (old && (old.seat_rows !== rows || old.seat_cols !== cols) && !(await syncSeats(pool, eventId, tierId, rows, cols, seatMode))) redirect(`/admin/events/${eventId}?err=seat_booked#tiers`);
    }
    await run("UPDATE ticket_tiers SET name_en=?,name_ar=?,desc_en=?,desc_ar=?,price=?,quantity=?,max_per_order=?,color=?,sort_order=?,active=?,seated=?,seat_rows=?,seat_cols=?,stage_kind=?,stage_label=?,seat_mode=?,table_pricing=?,min_guests=?,plan_cols=?,plan_view=?,inc_keys=?,inc_ar=?,inc_en=? WHERE id=? AND event_id=?", [...vals, seated, seated ? rows : 0, seated ? cols : 0, stageKind, stageLabel, seatMode, pricing, minGuests, planCols, planView, incKeys, incAr, incEn, tierId, eventId]);
  } else {
    const r = await run("INSERT INTO ticket_tiers (name_en,name_ar,desc_en,desc_ar,price,quantity,max_per_order,color,sort_order,active,seated,seat_rows,seat_cols,stage_kind,stage_label,seat_mode,table_pricing,min_guests,plan_cols,plan_view,inc_keys,inc_ar,inc_en,event_id) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", [...vals, seated, seated ? rows : 0, seated ? cols : 0, stageKind, stageLabel, seatMode, pricing, minGuests, planCols, planView, incKeys, incAr, incEn, eventId]);
    tid = r.insertId;
  }
  if (seated && tid) { await syncSeats(await db(), eventId, tid, rows, cols, seatMode); await run("UPDATE ticket_tiers SET quantity=(SELECT COUNT(*) FROM seats WHERE tier_id=? AND blocked=0) WHERE id=?", [tid, tid]); }
  await log(me, tierId ? "update" : "create", "tiers", tierId, name);
  revalidatePath("/", "layout");
  redirect(`/admin/events/${eventId}?saved=1#tiers`);
}
// ===== تصميم القاعة: مكان المسرح والمدخل ومكان كل فئة (يمين/شمال/وسط) وترتيبها =====
export async function saveLayout(eventId: number, fd: FormData) {
  const me = await requireUser();
  const sides = ["top", "bottom", "left", "right"], areas = ["full", "left", "center", "right"];
  let stage = String(fd.get("stage_side")), ent = String(fd.get("entrance_side"));
  if (!sides.includes(stage)) stage = "top";
  if (!sides.includes(ent) || ent === stage) ent = stage === "bottom" ? "top" : "bottom";
  let order: { id: number; area: string; sections: string | null; weight: number }[] = [];
  try { const a = JSON.parse(String(fd.get("order") || "[]")); if (Array.isArray(a)) order = a.map((x) => { const secs = Array.isArray(x.sections) ? x.sections.slice(0, 3).map((s: { area: string; count: number }) => ({ area: areas.includes(s.area) && s.area !== "full" ? s.area : "left", count: Math.max(1, Math.min(60, Math.floor(Number(s.count)) || 1)) })) : []; return { id: Number(x.id), area: areas.includes(x.area) ? x.area : "full", sections: secs.length > 1 ? JSON.stringify(secs) : null, weight: Math.max(1, Math.min(6, Math.floor(Number(x.weight)) || 1)) }; }).filter((x) => Number.isInteger(x.id)); } catch { /* ignore */ }
  await run("UPDATE events SET plan_stage_side=?,plan_entrance_side=? WHERE id=?", [stage, ent, eventId]);
  for (let i = 0; i < order.length; i++) await run("UPDATE ticket_tiers SET plan_area=?,plan_sections=?,plan_weight=?,sort_order=? WHERE id=? AND event_id=?", [order[i].area, order[i].sections, order[i].weight, i + 1, order[i].id, eventId]);
  await log(me, "update", "layout", eventId, "");
  revalidatePath("/", "layout");
  redirect(`/admin/events/${eventId}?saved=1#layout`);
}

export async function deleteTier(eventId: number, tierId: number) {
  const me = await requireUser();
  const used = await one<{ c: number }>("SELECT COUNT(*) c FROM order_items WHERE tier_id=?", [tierId]);
  if (used && used.c > 0) await run("UPDATE ticket_tiers SET active=0 WHERE id=? AND event_id=?", [tierId, eventId]); // فيه حجوزات: نخفيها بس
  else await run("DELETE FROM ticket_tiers WHERE id=? AND event_id=?", [tierId, eventId]);
  await log(me, "delete", "tiers", tierId, "");
  revalidatePath("/", "layout");
  redirect(`/admin/events/${eventId}?saved=1#tiers`);
}

// ===== الحجوزات =====
export async function orderAction(orderId: number, action: "paid" | "cancelled" | "refunded" | "wallet_full" | "wallet_net") {
  const me = await requireUser(action === "paid" || action === "cancelled" ? undefined : "admin"); // الاسترداد للمدير فقط
  if (action === "paid") {
    const r = await markPaid(orderId, { note: `Marked paid by ${me.name}` });
    if (!r.ok) redirect(`/admin/orders/${orderId}?err=${r.error}`);
    await scheduleDelivery(orderId);
  } else if (action === "wallet_full" || action === "wallet_net") {
    const r = await refundToWallet(orderId, action === "wallet_full");
    if (!r.ok) redirect(`/admin/orders/${orderId}?err=${r.error}`);
  } else await closeOrder(orderId, action);
  await log(me, `status:${action}`, "orders", orderId, "");
  revalidatePath("/admin/orders");
  redirect(`/admin/orders/${orderId}?saved=1`);
}

export async function doCheckIn(_: unknown, fd: FormData): Promise<CheckInResult | null> {
  await requireUser();
  const code = String(fd.get("code") || "").trim();
  if (!code) return null;
  const r = await checkIn(code, true);
  if (r.state !== "invalid") return r;
  const byCard = await checkInByCard(code); // مش كود تذكرة؟ جرّبه كـ UID كارت NFC
  return byCard.card ? byCard : r;
}

export async function boxOfficeSale(eventId: number, fd: FormData) {
  const me = await requireUser();
  const items = [...fd.keys()].filter((k) => k.startsWith("q_")).map((k) => ({ tierId: Number(k.slice(2)), qty: Number(fd.get(k)) || 0 }));
  const r = await createBoxOffice({ eventId, items, name: String(fd.get("name") || ""), phone: String(fd.get("phone") || ""), cardUid: String(fd.get("card_uid") || "") });
  if ("error" in r) redirect(`/admin/boxoffice?event=${eventId}&err=${r.error}`);
  await log(me, "create", "orders", r.id, `Box office ${r.code}`);
  revalidatePath("/admin/orders");
  redirect(`/admin/orders/${r.id}?saved=1`);
}

// ===== العملاء =====
export async function adminWallet(customerId: number, fd: FormData) {
  const me = await requireUser("admin");
  const amount = Number(fd.get("amount")), note = String(fd.get("note") || "").trim();
  if (!Number.isFinite(amount) || amount === 0) redirect(`/admin/customers/${customerId}?err=amount`);
  const type = fd.get("type") === "adjust" ? "adjust" : "topup";
  const ok = await withTx(async (c) => {
    const cu = await lockCustomer(c, customerId);
    if (!cu) return false;
    if (Number(cu.balance) + amount < 0) return false;
    await walletTx(c, customerId, type, amount, null, note || (type === "topup" ? "Top-up by admin" : "Adjustment by admin"));
    return true;
  });
  if (!ok) redirect(`/admin/customers/${customerId}?err=balance`);
  await log(me, type === "topup" ? "wallet:topup" : "wallet:adjust", "customers", customerId, `${amount}`);
  redirect(`/admin/customers/${customerId}?saved=1`);
}
export async function adminPoints(customerId: number, fd: FormData) {
  const me = await requireUser("admin");
  const pts = Math.trunc(Number(fd.get("points")));
  if (!pts) redirect(`/admin/customers/${customerId}?err=amount`);
  const ok = await withTx(async (c) => {
    const cu = await lockCustomer(c, customerId);
    if (!cu || Number(cu.points) + pts < 0) return false;
    await pointsTx(c, customerId, pts, "adjust", null);
    return true;
  });
  if (!ok) redirect(`/admin/customers/${customerId}?err=balance`);
  await log(me, "points:adjust", "customers", customerId, `${pts}`);
  redirect(`/admin/customers/${customerId}?saved=1`);
}
export async function adminCustomerSave(customerId: number, fd: FormData) {
  const me = await requireUser("admin");
  const pass = String(fd.get("password") || "");
  if (pass && pass.length < 8) redirect(`/admin/customers/${customerId}?err=pass`);
  const uid = normUid(String(fd.get("nfc_uid") || ""));
  if (uid && (uid.length < 8 || uid.length > 20)) redirect(`/admin/customers/${customerId}?err=nfc`);
  if (uid && (await one("SELECT id FROM customers WHERE nfc_uid=? AND id<>?", [uid, customerId]))) redirect(`/admin/customers/${customerId}?err=nfc_dup`);
  await run("UPDATE customers SET active=?, email_verified=?, nfc_uid=? WHERE id=?", [fd.get("active") ? 1 : 0, fd.get("email_verified") ? 1 : 0, uid || null, customerId]);
  if (pass) await run("UPDATE customers SET password_hash=? WHERE id=?", [await hashPassword(pass), customerId]);
  await log(me, "update", "customers", customerId, "");
  redirect(`/admin/customers/${customerId}?saved=1`);
}

export async function resendTickets(orderId: number) {
  const me = await requireUser();
  const r = await deliverOrder(orderId, await siteOrigin(), true);
  await log(me, "resend", "orders", orderId, `email:${r.email} wa:${r.whatsapp}`);
  redirect(`/admin/orders/${orderId}?${r.email || r.whatsapp ? "saved=1" : "err=DELIVERY"}`);
}

// قفل/فتح مقعد (ممر أو مكان غير متاح). مقعد عليه حجز مينفعش يتقفل.
export async function toggleSeatBlock(tierId: number, seatId: number): Promise<boolean> {
  await requireUser();
  const seat = await one<{ blocked: number }>("SELECT blocked FROM seats WHERE id=? AND tier_id=?", [seatId, tierId]);
  if (!seat) return false;
  if (!seat.blocked) {
    const live = await one("SELECT 1 x FROM order_seats os JOIN orders o ON o.id=os.order_id WHERE os.seat_id=? AND (o.status='paid' OR (o.status='pending' AND o.hold_expires_at>NOW()))", [seatId]);
    if (live) return false;
  }
  await run("UPDATE seats SET blocked=1-blocked WHERE id=?", [seatId]);
  await run("UPDATE ticket_tiers SET quantity=(SELECT COUNT(*) FROM seats WHERE tier_id=? AND blocked=0) WHERE id=?", [tierId, tierId]);
  revalidatePath("/", "layout");
  return true;
}

// ===== متابعة الإيميلات (Resend) =====
export async function sendTestMail(fd: FormData) {
  const user = await requireUser("admin");
  const to = String(fd.get("test_to") || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(to)) redirect("/admin/settings?mt=bad#email");
  const { sendMailDetailed } = await import("@/lib/mail");
  const { emailShell } = await import("@/lib/authmail");
  const r = await sendMailDetailed(to, "Ceen — test email", emailShell("إيميل تجريبي ✅", "لو وصلتك الرسالة دي يبقى ربط Resend شغّال تمام.", undefined, true), undefined, undefined, "test");
  await log(user, "test-mail", "settings", null, r.ok ? "ok" : (r.error ?? "").slice(0, 150));
  redirect(`/admin/settings?mt=${r.ok ? "ok" : "fail"}&me=${encodeURIComponent((r.error ?? "").slice(0, 400))}&mto=${encodeURIComponent(to)}#email`);
}

const EV: Record<string, string> = { sent: "sent", delivered: "delivered", delivery_delayed: "delayed", bounced: "bounced", complained: "complained", failed: "failed", opened: "opened", clicked: "opened", scheduled: "sent", canceled: "failed" };
// بيسأل Resend عن آخر حالة لآخر الإيميلات (بديل/تكملة للـ webhook)
export async function refreshMailStatus(customerId: number | null) {
  await requireUser();
  const { cfg } = await import("@/lib/cfg");
  const { q } = await import("@/lib/db");
  const c = await cfg();
  if (c.resend_key) {
    const rows = await q<{ id: number; resend_id: string }>(
      `SELECT id,resend_id FROM mail_log WHERE resend_id IS NOT NULL AND channel='email' ${customerId ? "AND customer_id=?" : ""} ORDER BY id DESC LIMIT 25`, customerId ? [customerId] : []);
    await Promise.all(rows.map(async (r) => {
      try {
        const res = await fetch(`https://api.resend.com/emails/${r.resend_id}`, { headers: { Authorization: `Bearer ${c.resend_key}` }, signal: AbortSignal.timeout(10000) });
        if (!res.ok) return;
        const j = (await res.json()) as { last_event?: string };
        const st = EV[j.last_event ?? ""];
        if (st) await run("UPDATE mail_log SET status=?, status_at=NOW() WHERE id=?", [st, r.id]);
      } catch { /* ignore */ }
    }));
  }
  const back = customerId ? `/admin/customers/${customerId}#mail` : "/admin/settings?mtab=1#email";
  revalidatePath(back.split("#")[0]);
  redirect(back);
}

export async function adminResendVerify(customerId: number) {
  await requireUser();
  const c = await one<{ id: number; name: string; email: string }>("SELECT id,name,email FROM customers WHERE id=?", [customerId]);
  if (!c) redirect("/admin/customers");
  const { sendVerification } = await import("@/lib/authmail");
  await sendVerification(c.id, c.email, c.name, "ar");
  redirect(`/admin/customers/${customerId}?saved=1#mail`);
}

// ===== مزايا الباقة (كروت بصور) =====
export async function saveFeature(packageId: number, featureId: number | null, fd: FormData) {
  const me = await requireUser();
  const t = (k: string, n = 255) => String(fd.get(k) ?? "").trim().slice(0, n) || null;
  const title = t("title_en", 200);
  if (!title) redirect(`/admin/sponsor_packages/${packageId}?err=feat_title#features`);
  const img = t("image_url", 500);
  if (img && !/^(https?:\/\/|\/)/i.test(img)) redirect(`/admin/sponsor_packages/${packageId}?err=feat_img#features`);
  const vals = [title, t("title_ar", 200), t("duration_en", 120), t("duration_ar", 120), t("desc_en", 2000), t("desc_ar", 2000), img, Math.floor(Number(fd.get("sort_order"))) || 0];
  if (featureId) await run("UPDATE package_features SET title_en=?,title_ar=?,duration_en=?,duration_ar=?,desc_en=?,desc_ar=?,image_url=?,sort_order=? WHERE id=? AND package_id=?", [...vals, featureId, packageId]);
  else await run("INSERT INTO package_features (title_en,title_ar,duration_en,duration_ar,desc_en,desc_ar,image_url,sort_order,package_id) VALUES (?,?,?,?,?,?,?,?,?)", [...vals, packageId]);
  await log(me, featureId ? "update" : "create", "sponsor_packages", packageId, "feature: " + title);
  revalidatePath("/", "layout");
  redirect(`/admin/sponsor_packages/${packageId}?saved=1#features`);
}
export async function deleteFeature(packageId: number, featureId: number) {
  const me = await requireUser();
  await run("DELETE FROM package_features WHERE id=? AND package_id=?", [featureId, packageId]);
  await log(me, "delete", "sponsor_packages", packageId, "feature");
  revalidatePath("/", "layout");
  redirect(`/admin/sponsor_packages/${packageId}?saved=1#features`);
}
