import { t as dict, type Locale } from "@/lib/i18n";
import { getActiveSponsors, type EventItem } from "@/lib/content";
import { includeList } from "@/lib/inclusions";
import { getTiers, remaining } from "@/lib/tickets";
import { getSeats } from "@/lib/seats";
import { payLabel, payDetails } from "@/lib/pay";
import { fawaterkEnabled } from "@/lib/fawaterk";
import type { TierView } from "@/components/BookingForm";
import { str } from "@/lib/strings";
import { cfg, captchaKey, googleOn, mailOn } from "@/lib/cfg";
import { getCustomer } from "@/lib/customer";

// بيانات الحجز المشتركة بين صفحة الفعالية (كروت الفئات) وصفحة الحجز (الخريطة والدفع)
export async function loadBooking(l: Locale, e: EventItem) {
  const b = dict(l).book;
  const tiers = await getTiers(e.id);
  const seatMaps = new Map(await Promise.all(tiers.filter((x) => x.seated).map(async (x) => [x.id, await getSeats(x.id)] as const)));
  const views: TierView[] = tiers.map((x) => ({ seats: seatMaps.get(x.id), id: x.id, name: (l === "ar" && x.name_ar) || x.name_en, desc: (l === "ar" && x.desc_ar) || x.desc_en, price: x.price, left: x.seated ? (seatMaps.get(x.id) ?? []).filter((z) => !z.taken && !z.blocked).length : remaining(x), max: x.max_per_order, color: x.color, stageKind: x.stage_kind, seatMode: x.seat_mode, pricing: x.table_pricing, minGuests: Number(x.min_guests) || 0, includes: includeList(x.inc_keys, l === "ar" ? x.inc_ar || x.inc_en : x.inc_en || x.inc_ar, l), view: x.plan_view === "list" ? "list" : "map", perRow: Number(x.plan_cols) || 0, weight: Number(x.plan_weight) || 1, area: x.plan_area || "full", sections: (() => { try { const a = JSON.parse(x.plan_sections || "[]"); return Array.isArray(a) ? a : []; } catch { return []; } })(), stageLabel: x.stage_kind === "custom" ? x.stage_label : null }));
  const fwOn = await fawaterkEnabled();
  const methods = e.methods.filter((m) => m !== "fawaterk" || fwOn).map((k) => ({ key: k, label: payLabel(k, l) }));
  const me = await getCustomer();
  const c = await cfg();
  const auth = { t: str(l).acc as unknown as Record<string, string>, errors: str(l).acc.errors as Record<string, string>, captcha: captchaKey(c), google: googleOn(c), canReset: mailOn(c) };
  const brands = [...new Set([...e.partnerLogos, ...(await getActiveSponsors()).map((z) => z.logo)])].slice(0, 8);
  const payInfo = payDetails(c, l);
  return { b, views, methods, me, auth, brands, payInfo, allowBalance: e.allowBalance };
}
