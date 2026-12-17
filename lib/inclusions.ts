// المشمول في سعر الفرد/التربيزة — اختيارات جاهزة + سطور حرة بتتكتب في فورم الفئة
export const INCLUSIONS = [
  { key: "food", en: "Food", ar: "أكل", emoji: "🍽️" },
  { key: "drinks", en: "Drinks", ar: "مشروبات", emoji: "🥤" },
  { key: "soft", en: "Soft drinks", ar: "مشروبات غازية", emoji: "🧃" },
  { key: "hot", en: "Hot drinks", ar: "مشروبات ساخنة", emoji: "☕" },
  { key: "hookah", en: "Hookah", ar: "شيشة", emoji: "💨" },
  { key: "snacks", en: "Snacks", ar: "سناكس", emoji: "🍿" },
  { key: "dessert", en: "Dessert", ar: "حلويات", emoji: "🍰" },
  { key: "bottle", en: "Bottle service", ar: "زجاجة / بوتل سيرفس", emoji: "🍾" },
  { key: "valet", en: "Valet parking", ar: "صف سيارات", emoji: "🚗" },
  { key: "entry", en: "Entry", ar: "الدخول", emoji: "🎟️" },
  { key: "service", en: "Service charge", ar: "خدمة", emoji: "✔️" },
] as const;

export function includeList(keys: string | null | undefined, custom: string | null | undefined, l: "ar" | "en"): string[] {
  const out: string[] = [];
  for (const k of String(keys || "").split(",").filter(Boolean)) { const i = INCLUSIONS.find((z) => z.key === k); if (i) out.push(`${i.emoji} ${i[l]}`); }
  for (const line of String(custom || "").split("\n")) { const s = line.trim(); if (s) out.push(`✔️ ${s}`); }
  return out;
}
