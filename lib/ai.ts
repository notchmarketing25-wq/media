import { cfg, aiOn } from "./cfg";

export class AiError extends Error {}
export async function claude(system: string, user: string, maxTokens = 1200): Promise<string> {
  const c = await cfg();
  if (!aiOn(c)) throw new AiError("AI is not enabled. Add the Anthropic key in Settings.");
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST", headers: { "x-api-key": c.anthropic_key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: (c.ai_model || "claude-sonnet-5-5").trim().toLowerCase().replace(/\s+/g, "-"), max_tokens: maxTokens, system, messages: [{ role: "user", content: user }] }), signal: AbortSignal.timeout(60000),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new AiError(`Claude API ${r.status}: ${j?.error?.message ?? "request failed"}`);
  return String(j.content?.filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("") ?? "").trim();
}

const BRAND = "You write for NOTCH Media, an Egyptian events, ads and news company. Be concise, vivid, accurate. Never invent facts (artists, prices, addresses) that are not given.";
export async function translate(text: string, to: "ar" | "en"): Promise<string> {
  const dst = to === "ar" ? "Egyptian-friendly Modern Standard Arabic (clear, natural, not stiff)" : "natural, fluent English";
  return claude(`${BRAND} Translate the user's text into ${dst}. Keep names, numbers, line breaks and formatting. Output only the translation.`, text);
}
export type WriteKind = "event_desc" | "entry_rules" | "payment_info" | "tier_desc" | "news_body" | "news_excerpt" | "ad_text" | "sponsor_benefits";
const KINDS: Record<WriteKind, string> = {
  event_desc: "Write an engaging event description (80-140 words, 2 short paragraphs) for the event page.",
  entry_rules: "Write 4-6 short entry rules/instructions for attendees, one per line, no bullets or numbering.",
  payment_info: "Write short, clear instructions telling the customer how to complete payment by the manual method(s) given and what happens next (confirmation after payment). 2-4 short lines.",
  tier_desc: "Write a one-sentence description of this ticket type (what's included), max 18 words.",
  news_body: "Write a news article (150-250 words) in an engaging journalistic tone with short paragraphs.",
  news_excerpt: "Write a one-sentence teaser (max 25 words) for the news item.",
  ad_text: "Write a punchy ad line (max 14 words).",
  sponsor_benefits: "Write 5-7 sponsor package benefits, one per line, no bullets. Use the format 'Benefit title — short explanation'.",
};
export async function write(kind: WriteKind, lang: "ar" | "en", ctx: Record<string, string>): Promise<string> {
  const info = Object.entries(ctx).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n");
  const language = lang === "ar" ? "Arabic (Egyptian-friendly Modern Standard Arabic)" : "English";
  return claude(`${BRAND} ${KINDS[kind]} Write in ${language}. Output only the text.`, info || "(no details provided)");
}
export type TierIdea = { name_en: string; name_ar: string; desc_en: string; desc_ar: string; price: number };
export async function suggestTiers(ctx: Record<string, string>): Promise<TierIdea[]> {
  const info = Object.entries(ctx).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n");
  const out = await claude(`${BRAND} Suggest 3-4 ticket tiers for this event (e.g. General, Premium, VIP). Prices are in EGP and should be plausible for Egypt; if the user gave a price hint use it as the base. Respond with ONLY a JSON array of objects with keys name_en, name_ar, desc_en, desc_ar, price (number). No markdown.`, info || "(no details)", 1500);
  const m = out.match(/\[[\s\S]*\]/);
  const arr = JSON.parse(m ? m[0] : out);
  return (Array.isArray(arr) ? arr : []).slice(0, 5).map((t) => ({ name_en: String(t.name_en ?? ""), name_ar: String(t.name_ar ?? ""), desc_en: String(t.desc_en ?? ""), desc_ar: String(t.desc_ar ?? ""), price: Math.max(0, Number(t.price) || 0) }));
}
