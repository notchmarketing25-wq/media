import { getTiers } from "@/lib/tickets";
import { saveLayout } from "@/app/admin/actions";
import { one } from "@/lib/db";
import { t as tr } from "@/lib/i18n";
import { VenueDesigner } from "./VenueDesigner";

export async function VenueDesignerSection({ eventId }: { eventId: number }) {
  const tiers = (await getTiers(eventId, false)).filter((x) => x.seated);
  if (!tiers.length) return null;
  const ev = await one<{ plan_stage_side: string; plan_entrance_side: string }>("SELECT plan_stage_side,plan_entrance_side FROM events WHERE id=?", [eventId]);
  return (
    <section id="layout" className="mt-12 rounded-2xl border border-white/10 p-5">
      <h2 className="mb-1 text-xl font-black">🗺️ تصميم القاعة</h2>
      <p className="mb-5 text-sm text-white/50">حدد مكان المسرح والمدخل، ومكان كل فئة (شمال / وسط / يمين) وترتيبها. المعاينة على الجنب هي نفس اللي هيشوفه العميل.</p>
      <VenueDesigner action={saveLayout.bind(null, eventId)} stageSide={ev?.plan_stage_side ?? "top"} entranceSide={ev?.plan_entrance_side ?? "bottom"} labels={tr("ar").book as unknown as Record<string, string>}
        tiers={tiers.map((x) => ({ id: x.id, name: x.name_ar || x.name_en, color: x.color, price: x.price, rows: x.seat_rows, cols: x.seat_cols, mode: x.seat_mode, pricing: x.table_pricing, minGuests: Number(x.min_guests) || 0, perRow: Number(x.plan_cols) || 0, weight: Number(x.plan_weight) || 1, stageKind: x.stage_kind, stageLabel: x.stage_label ?? "", area: x.plan_area || "full", sections: (() => { try { const a = JSON.parse(x.plan_sections || "[]"); return Array.isArray(a) ? a : []; } catch { return []; } })() }))} />
    </section>
  );
}
