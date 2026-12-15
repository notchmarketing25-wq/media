import Link from "next/link";
import { notFound } from "next/navigation";
import { one } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSeats } from "@/lib/seats";
import { PageHead } from "@/components/admin";
import { SeatEditor } from "@/components/SeatEditor";

export default async function Page({ params }: { params: Promise<{ tierId: string }> }) {
  await requireUser();
  const id = Number((await params).tierId);
  const t = await one<{ id: number; event_id: number; name_en: string; seated: number }>("SELECT id,event_id,name_en,seated FROM ticket_tiers WHERE id=?", [id]);
  if (!t || !t.seated) notFound();
  return (
    <>
      <PageHead title={`خريطة المقاعد — ${t.name_en}`}><Link href={`/admin/events/${t.event_id}#tiers`} className="text-sm font-bold text-white/60">← رجوع للفعالية</Link></PageHead>
      <SeatEditor tierId={id} seats={await getSeats(id)} />
    </>
  );
}
