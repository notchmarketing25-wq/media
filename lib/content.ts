import { one, q, run } from "./db";
import type { Locale } from "./i18n";

type L = Record<Locale, string>;
type Color = "pink" | "lemon" | "turq";
export type EventItem = { slug: string; title: L; desc: L; date: string; venue: L; category: L; color: Color; image: string | null; ticketUrl: string | null; featured: boolean };
export type NewsItem = { slug: string; title: L; excerpt: L; body: L; date: string; category: L; color: Color; image: string | null };
export type Ad = { id: number; title: L; text: L; color: Color; image: string | null };

type R = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const pair = (r: R, k: string): L => ({ ar: r[`${k}_ar`] ?? r[`${k}_en`] ?? "", en: r[`${k}_en`] ?? r[`${k}_ar`] ?? "" });
const iso = (s: string) => s.replace(" ", "T");

const mapEvent = (r: R): EventItem => ({
  slug: r.slug, title: pair(r, "title"), desc: pair(r, "desc"), date: iso(r.starts_at), venue: pair(r, "venue"),
  category: { ar: r.cat_ar ?? "", en: r.cat_en ?? "" }, color: r.color, image: r.image_url, ticketUrl: r.ticket_url, featured: !!r.featured,
});
const mapNews = (r: R): NewsItem => ({
  slug: r.slug, title: pair(r, "title"), excerpt: pair(r, "excerpt"), body: pair(r, "body"), date: String(r.published_at).slice(0, 10),
  category: { ar: r.cat_ar ?? "", en: r.cat_en ?? "" }, color: r.color, image: r.image_url,
});

const EV = `SELECT e.*, c.name_ar cat_ar, c.name_en cat_en FROM events e LEFT JOIN categories c ON c.id=e.category_id WHERE e.status='published'`;
const NW = `SELECT n.*, c.name_ar cat_ar, c.name_en cat_en FROM news n LEFT JOIN categories c ON c.id=n.category_id WHERE n.status='published' AND n.published_at <= NOW()`;

export async function getEvents(limit = 100, upcomingOnly = false): Promise<EventItem[]> {
  const rows = await q<R>(`${EV} ${upcomingOnly ? "AND e.starts_at >= NOW() - INTERVAL 1 DAY" : ""} ORDER BY e.featured DESC, e.starts_at ASC LIMIT ?`, [limit]);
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

export async function getAds(placement: "home" | "events" | "news"): Promise<Ad[]> {
  const rows = await q<R>(
    `SELECT * FROM ads WHERE status='active' AND placement=? AND (starts_at IS NULL OR starts_at<=NOW()) AND (ends_at IS NULL OR ends_at>=NOW()) ORDER BY sort_order ASC, id DESC LIMIT 6`, [placement]);
  return rows.map((r) => ({ id: r.id, title: pair(r, "title"), text: pair(r, "text"), color: r.color, image: r.image_url }));
}

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await q<{ k: string; v: string }>("SELECT k,v FROM settings");
  const s = Object.fromEntries(rows.map((r) => [r.k, r.v ?? ""]));
  s.whatsapp ||= process.env.NEXT_PUBLIC_WHATSAPP || "";
  s.email ||= process.env.NEXT_PUBLIC_EMAIL || "";
  s.site_name ||= "NOTCH Media";
  return s;
}
