import { siteOrigin } from "@/lib/origin";
import Link from "next/link";
import { notFound } from "next/navigation";
import { one, q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Badge, Flash, PageHead, td, th, when } from "@/components/admin";
import { Confirm } from "@/components/AdminForms";
import { orderAction, resendTickets } from "../../../actions";
import { money, payLabel } from "@/lib/pay";
import { Qr } from "@/components/Qr";

type O = { proof_url: string | null; proof_at: string | null; customer_id: number | null; discount: number; source: string; id: number; code: string; event_id: number; title: string; name: string; email: string; phone: string; payment_method: string; status: string; qty: number; subtotal: number; fee: number; total: number; note: string | null; locale: string; hold_expires_at: string; paid_at: string | null; created_at: string };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const id = Number((await params).id);
  const sp = await searchParams;
  const o = await one<O>("SELECT o.*, e.title_en title FROM orders o JOIN events e ON e.id=o.event_id WHERE o.id=?", [id]);
  if (!o) notFound();
  const items = await q<{ tier_name: string; qty: number; unit_price: number }>("SELECT tier_name,qty,unit_price FROM order_items WHERE order_id=?", [id]);
  const tickets = await q<{ code: string; tier_name: string; voided: number; checked_in_at: string | null }>("SELECT code,tier_name,voided,checked_in_at FROM tickets WHERE order_id=?", [id]);
  const wa = o.phone.replace(/\D/g, "");
  const link = `${await siteOrigin()}/${o.locale}/order/${o.code}`;
  const expired = o.status === "pending" && new Date(o.hold_expires_at.replace(" ", "T") + "Z") < new Date();
  return (
    <>
      <PageHead title={`حجز ${o.code}`}><Link href="/admin/orders" className="text-sm font-bold text-white/60">← رجوع</Link></PageHead>
      <Flash sp={sp} />
      {sp.err === "NOT_PAID" && <p className="mb-6 rounded-xl bg-pink/20 p-3 text-sm font-bold text-pink">الطلب مش مدفوع.</p>}
      {sp.err === "NO_CUSTOMER" && <p className="mb-6 rounded-xl bg-pink/20 p-3 text-sm font-bold text-pink">الطلب ده من غير حساب عميل، مفيش محفظة. استخدم «استرداد» العادي.</p>}
      {sp.err === "NO_STOCK" && <p className="mb-6 rounded-xl bg-pink/20 p-3 text-sm font-bold text-pink">الحجز انتهى والفئة خلصت، مينفعش يتأكد.</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-2 rounded-2xl border border-white/10 p-5 text-sm">
          <p className="flex items-center gap-3 text-lg font-black"><Badge v={expired ? "expired" : o.status} />{o.title}</p>
          <p><b>{o.name}</b></p>
          <p dir="ltr" className="text-start"><a className="text-turq" href={`tel:${o.phone}`}>{o.phone}</a> · {o.email}</p>
          <p>الدفع: {payLabel(o.payment_method, "ar")}{o.source === "box_office" && " · شباك"}{o.customer_id ? <> · <Link href={`/admin/customers/${o.customer_id}`} className="text-turq">حساب العميل</Link></> : " · زائر"}</p>
          {Number(o.discount) > 0 && <p className="text-turq">خصم نقاط: {money(o.discount, "ar")}</p>}
          <p>تاريخ الطلب: {when(o.created_at)} {o.paid_at && `· اتدفع: ${when(o.paid_at)}`}</p>
          {o.status === "pending" && <p className="text-lemon">ينتهي الحجز: {when(o.hold_expires_at)}</p>}
          <div className="flex flex-wrap gap-4 pt-2 font-bold">
            <a href={`https://wa.me/${wa}?text=${encodeURIComponent(link)}`} className="text-lemon">واتساب العميل ↗</a>
            <a href={`/${o.locale}/order/${o.code}`} target="_blank" className="text-turq">صفحة العميل ↗</a>
          </div>
          {o.proof_url ? <div className="pt-3"><p className="mb-1 font-black text-turq">🧾 صورة التحويل (اترفعت {when(o.proof_at ?? "")})</p><a href={`/api/order/${o.code}/proof?v=${encodeURIComponent(o.proof_url)}`} target="_blank"><img src={`/api/order/${o.code}/proof?v=${encodeURIComponent(o.proof_url)}`} alt="" className="max-h-80 rounded-xl border border-white/15" /></a></div> : o.status === "pending" && o.payment_method !== "fawaterk" && o.payment_method !== "cash" ? <p className="pt-2 text-xs text-white/40">لسه العميل ما رفعش صورة التحويل.</p> : null}
          {o.note && <p className="whitespace-pre-line pt-2 text-xs text-white/40">{o.note}</p>}
        </div>
        <div className="rounded-2xl border border-white/10 p-5">
          <table className="w-full text-sm"><thead><tr><th className={th}>الفئة</th><th className={th}>العدد</th><th className={th}>السعر</th></tr></thead>
            <tbody>{items.map((i, k) => <tr key={k} className="border-t border-white/10"><td className={td}>{i.tier_name}</td><td className={td}>{i.qty}</td><td className={td}>{money(i.unit_price, "ar")}</td></tr>)}</tbody></table>
          <div className="mt-3 space-y-1 border-t border-white/10 pt-3 text-sm">
            <p>المجموع: {money(o.subtotal, "ar")}</p><p>رسوم الخدمة: {money(o.fee, "ar")}</p><p className="text-lg font-black">الإجمالي: {money(o.total, "ar")}</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-5">
            {o.status !== "paid" && o.status !== "refunded" && <Confirm action={orderAction.bind(null, o.id, "paid")} label="✅ تأكيد الدفع وإصدار التذاكر" message="تأكيد استلام الفلوس؟" className="rounded-full bg-turq px-5 py-2 text-sm font-black text-ink" />}
            {o.status === "paid" && o.email && <Confirm action={resendTickets.bind(null, o.id)} label="إعادة إرسال التذاكر (إيميل/واتساب)" message="إرسال التذاكر للعميل تاني؟" className="text-sm font-bold text-turq" />}
            {o.status === "paid" && o.customer_id && <Confirm action={orderAction.bind(null, o.id, "wallet_full")} label="↩️ استرداد كامل للمحفظة (فعالية اتلغت)" message="رجوع كامل المبلغ (شامل الرسوم) لمحفظة العميل؟" className="text-sm font-bold text-turq" />}
            {o.status === "paid" && o.customer_id && <Confirm action={orderAction.bind(null, o.id, "wallet_net")} label="↩️ استرداد للمحفظة (بدون الرسوم)" message="رجوع المبلغ بدون رسوم الخدمة لمحفظة العميل؟" className="text-sm font-bold text-turq" />}
            {o.status === "paid" && <Confirm action={orderAction.bind(null, o.id, "refunded")} label="استرداد (إلغاء التذاكر)" message="تأكيد الاسترداد؟ التذاكر هتتلغي. (الفلوس بترجّعها إنت يدوي)" className="text-sm font-bold text-lemon" />}
            {(o.status === "pending" || o.status === "expired" || o.status === "paid") && <Confirm action={orderAction.bind(null, o.id, "cancelled")} label="إلغاء الحجز" message="إلغاء الحجز وتحرير التذاكر؟" />}
          </div>
        </div>
      </div>
      {tickets.length > 0 && (
        <>
          <h2 className="mb-3 mt-8 font-black">التذاكر</h2>
          <div className="flex flex-wrap gap-3">{tickets.map((t) => (
            <div key={t.code} className="rounded-xl border border-white/10 p-3 text-sm">{!t.voided && <Qr code={t.code} size={120} />}<p className="mt-2 font-bold" dir="ltr">{t.code}</p><p className="text-white/50">{t.tier_name}</p>
              <p className={t.voided ? "text-pink" : t.checked_in_at ? "text-lemon" : "text-turq"}>{t.voided ? "ملغاة" : t.checked_in_at ? `دخل ${when(t.checked_in_at)}` : "صالحة"}</p></div>))}</div>
        </>
      )}
    </>
  );
}
