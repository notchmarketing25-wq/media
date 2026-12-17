import { one, q, run } from "./db";
import type { Locale } from "./i18n";

type L = Record<Locale, string>;
type Color = "pink" | "lemon" | "turq";
export type EventItem = { planStageSide: string; planEntranceSide: string; id: number; slug: string; title: L; desc: L; date: string; venue: L; category: L; color: Color; image: string | null; ticketUrl: string | null; featured: boolean;
  gallery: string[]; bookingMode: string; methods: string[]; payInfo: L; notice: L; mapUrl: string | null; doorsAt: string | null; salesOpen: boolean; fee: number; allowBalance: boolean;
  salesStart: string | null; salesEnd: string | null; organizer: L | null; organizerLogo: string | null; organizerUrl: string | null; priceMin: number | null; priceMax: number | null; entryRules: L; facilities: string[]; partnerLogos: string[] };
export type NewsItem = { slug: string; title: L; excerpt: L; body: L; date: string; category: L; color: Color; image: string | null };
export type Ad = { id: number; title: L; text: L; color: Color; image: string | null };

type R = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const pair = (r: R, k: string): L => ({ ar: r[`${k}_ar`] ?? r[`${k}_en`] ?? "", en: r[`${k}_en`] ?? r[`${k}_ar`] ?? "" });
const firstOf = (g: string | null): string | null => { try { const a = JSON.parse(g || "[]"); return Array.isArray(a) && typeof a[0] === "string" ? a[0] : null; } catch { return null; } };
const iso = (s: string) => s.replace(" ", "T");

const mapEvent = (r: R): EventItem => ({
  planStageSide: r.plan_stage_side || "top", planEntranceSide: r.plan_entrance_side || "bottom",
  id: r.id, slug: r.slug, title: pair(r, "title"), desc: pair(r, "desc"), date: iso(r.starts_at), venue: pair(r, "venue"),
  category: { ar: r.cat_ar ?? r.cat_en ?? "", en: r.cat_en ?? r.cat_ar ?? "" }, color: r.color, image: r.image_url || firstOf(r.gallery), ticketUrl: r.ticket_url, featured: !!r.featured,
  gallery: (() => { try { const a = JSON.parse(r.gallery || "[]"); return Array.isArray(a) ? a : []; } catch { return []; } })(),
  bookingMode: r.booking_mode, methods: String(r.payment_methods || "").split(",").filter(Boolean), payInfo: pair(r, "payment_info"), notice: pair(r, "booking_notice"),
  mapUrl: r.map_url, doorsAt: r.doors_at ? iso(r.doors_at) : null, fee: Number(r.fee_per_ticket || 0), allowBalance: r.allow_balance === undefined || r.allow_balance === null ? true : Number(r.allow_balance) === 1,
  salesOpen: !!r.sales_open, salesStart: r.sales_start ? iso(r.sales_start) : null, salesEnd: r.sales_end ? iso(r.sales_end) : null,
  priceMin: r.pmin === null || r.pmin === undefined ? null : Number(r.pmin), priceMax: r.pmax === null || r.pmax === undefined ? null : Number(r.pmax),
  organizer: r.org_en || r.org_ar ? { en: r.org_en ?? r.org_ar, ar: r.org_ar ?? r.org_en } : r.organizer ? { en: r.organizer, ar: r.organizer } : null, organizerLogo: r.org_logo || null, organizerUrl: r.org_url || null, entryRules: pair(r, "entry_rules"), facilities: String(r.facilities || "").split(",").filter(Boolean),
  partnerLogos: (() => { try { const a = JSON.parse(r.partner_logos || "[]"); return Array.isArray(a) ? a.filter((x: unknown) => typeof x === "string") : []; } catch { return []; } })(),
});
const mapNews = (r: R): NewsItem => ({
  slug: r.slug, title: pair(r, "title"), excerpt: pair(r, "excerpt"), body: pair(r, "body"), date: String(r.published_at).slice(0, 10),
  category: { ar: r.cat_ar ?? r.cat_en ?? "", en: r.cat_en ?? r.cat_ar ?? "" }, color: r.color, image: r.image_url,
});

const EV = `SELECT e.*, ((e.sales_start IS NULL OR e.sales_start<=NOW()) AND (e.sales_end IS NULL OR e.sales_end>=NOW())) sales_open, (SELECT MIN(price) FROM ticket_tiers WHERE event_id=e.id AND active=1) pmin, (SELECT MAX(price) FROM ticket_tiers WHERE event_id=e.id AND active=1) pmax, c.name_ar cat_ar, c.name_en cat_en, og.name_en org_en, og.name_ar org_ar, og.logo_url org_logo, og.website org_url FROM events e LEFT JOIN categories c ON c.id=e.category_id LEFT JOIN organizers og ON og.id=e.organizer_id WHERE e.status='published'`;
const NW = `SELECT n.*, c.name_ar cat_ar, c.name_en cat_en FROM news n LEFT JOIN categories c ON c.id=n.category_id WHERE n.status='published' AND n.published_at <= NOW()`;

export async function getEvents(limit = 100, upcomingOnly = false): Promise<EventItem[]> {
  const rows = await q<R>(`${EV} ${upcomingOnly ? "AND e.starts_at >= NOW() - INTERVAL 1 DAY" : ""} ORDER BY e.featured DESC, e.starts_at ASC LIMIT ?`, [limit]);
  return rows.map(mapEvent);
}
export async function getPastEvents(limit = 60): Promise<EventItem[]> {
  const rows = await q<R>(`${EV} AND e.starts_at < NOW() - INTERVAL 1 DAY AND (e.image_url IS NOT NULL OR e.gallery IS NOT NULL) ORDER BY e.starts_at DESC LIMIT ?`, [limit]);
  return rows.map(mapEvent);
}
export async function getEvent(slug: string) { const r = await one<R>(`${EV} AND e.slug=?`, [slug]); return r ? mapEvent(r) : null; }

export async function getNews(limit = 100): Promise<NewsItem[]> {
  return (await q<R>(`${NW} ORDER BY n.featured DESC, n.published_at DESC LIMIT ?`, [limit])).map(mapNews);
}
export async function getNewsItem(slug: string) {
  const r = await one<R>(`${NW} AND n.slug=?`, [slug]);
  if (!r) return null;
  await run("UPDATE news SET views=views+1 WHERE id=?", [r.id]);
  return mapNews(r);
}

export async function getAds(placement: "home" | "events" | "news" | "banner_top" | "banner_inline" | "banner_bottom"): Promise<Ad[]> {
  const rows = await q<R>(
    `SELECT * FROM ads WHERE status='active' AND placement=? AND (starts_at IS NULL OR starts_at<=NOW()) AND (ends_at IS NULL OR ends_at>=NOW()) ORDER BY sort_order ASC, id DESC LIMIT 6`, [placement]);
  return rows.map((r) => ({ id: r.id, title: pair(r, "title"), text: pair(r, "text"), color: r.color, image: r.image_url }));
}

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await q<{ k: string; v: string }>("SELECT k,v FROM settings");
  const s = Object.fromEntries(rows.map((r) => [r.k, r.v ?? ""]));
  s.whatsapp ||= process.env.NEXT_PUBLIC_WHATSAPP || "";
  s.email ||= process.env.NEXT_PUBLIC_EMAIL || "";
  s.site_name ||= "Ceen";
  return s;
}

export type Feature = { title: L; duration: L; desc: L; image: string | null };
export type Pkg = { features: Feature[]; popular: boolean; id: number; name: L; priceMonthly: number; priceYearly: number; benefits: Record<Locale, string[]> };
export async function getPackages(): Promise<Pkg[]> {
  const rows = await q<R>("SELECT * FROM sponsor_packages WHERE active=1 ORDER BY sort_order, id");
  const lines = (s: string | null) => String(s || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const feats = await q<R>("SELECT * FROM package_features ORDER BY sort_order, id");
  return rows.map((r) => ({ features: feats.filter((f) => f.package_id === r.id).map((f) => ({ title: pair(f, "title"), duration: pair(f, "duration"), desc: pair(f, "desc"), image: f.image_url || null })), id: r.id, popular: !!r.popular, name: pair(r, "name"), priceMonthly: Number(r.price_monthly), priceYearly: Number(r.price_yearly), benefits: { en: lines(r.benefits_en || r.benefits_ar), ar: lines(r.benefits_ar || r.benefits_en) } }));
}
export async function getActiveSponsors(): Promise<{ company: string; logo: string }[]> {
  return q<{ company: string; logo: string }>("SELECT company, logo_url logo FROM sponsors WHERE status='active' AND logo_url IS NOT NULL AND (starts_at IS NULL OR starts_at<=NOW()) AND (ends_at IS NULL OR ends_at>=NOW()) ORDER BY id LIMIT 24");
}

export type Slide = { kind: "event" | "news"; href: string; title: L; image: string | null; color: Color; tag: L; date: string; place: L; price: { min: number; max: number } | null; bookable: boolean };
export async function getSlides(max = 6): Promise<Slide[]> {
  const ev = (await getEvents(20, true)).filter((e) => e.featured).slice(0, 4);
  const events = ev.length ? ev : (await getEvents(3, true));
  const nw = (await q<R>(`${NW} AND n.featured=1 ORDER BY n.published_at DESC LIMIT 3`)).map(mapNews);
  const news = nw.length ? nw : (await getNews(1));
  const s: Slide[] = events.map((e) => ({ kind: "event", href: `events/${e.slug}`, title: e.title, image: e.image, color: e.color, tag: e.category, date: e.date, place: e.venue,
    price: e.priceMin !== null ? { min: e.priceMin, max: e.priceMax ?? e.priceMin } : null, bookable: e.bookingMode !== "none" }));
  news.forEach((n) => s.push({ kind: "news", href: `news/${n.slug}`, title: n.title, image: n.image, color: n.color, tag: n.category, date: n.date, place: n.excerpt, price: null, bookable: false }));
  return s.slice(0, max);
}

// "العنوان — الشرح" => [العنوان, الشرح]
export const benefitParts = (b: string): [string, string] => { const m = b.split(/\s[—–-]\s/); return [m[0], m.slice(1).join(" — ")]; };
