import Link from "next/link";
import { notFound } from "next/navigation";
import { one, q } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { Badge, Flash, PageHead, td, th, when } from "@/components/admin";
import { inputCls } from "@/components/AdminForms";
import { adminCustomerSave, adminPoints, adminResendVerify, adminWallet, refreshMailStatus } from "../../../actions";
import { StatusPill } from "@/components/MailStatus";
import { mailHint } from "@/lib/mail";
import { money } from "@/lib/pay";

type C = { id: number; name: string; email: string; phone: string; balance: number; points: number; active: number; created_at: string; nfc_uid: string | null; email_verified: number; google_id: string | null };
const box = "rounded-2xl border border-white/10 p-5";

export default async function CustomerPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser();
  const id = Number((await params).id), sp = await searchParams;
  const c = await one<C>("SELECT * FROM customers WHERE id=?", [id]);
  if (!c) notFound();
  const orders = await q<{ id: number; code: string; status: string; total: number; title_en: string; created_at: string }>("SELECT o.id,o.code,o.status,o.total,e.title_en,o.created_at FROM orders o JOIN events e ON e.id=o.event_id WHERE o.customer_id=? ORDER BY o.id DESC LIMIT 50", [id]);
  const wtx = await q<{ type: string; amount: number; note: string; created_at: string }>("SELECT type,amount,note,created_at FROM wallet_transactions WHERE customer_id=? ORDER BY id DESC LIMIT 30", [id]);
  const mails = await q<{ id: number; kind: string | null; subject: string; ok: number; status: string | null; error: string | null; created_at: string; status_at: string | null }>("SELECT id,kind,subject,ok,status,error,created_at,status_at FROM mail_log WHERE channel='email' AND (customer_id=? OR recipient=?) ORDER BY id DESC LIMIT 50", [id, c.email]);
  const KIND: Record<string, string> = { verify: "تأكيد الإيميل", reset: "استعادة كلمة السر", tickets: "التذاكر", test: "تجربة" };
  const delivered = mails.filter((m) => m.status === "delivered" || m.status === "opened").length, bad = mails.filter((m) => !m.ok || ["bounced", "failed", "complained"].includes(m.status ?? "")).length;
  const err = { amount: "اكتب رقم صحيح", balance: "العملية هتخلي الرصيد بالسالب", pass: "كلمة السر 8 حروف على الأقل", nfc: "UID الكارت لازم 8-20 حرف/رقم Hex", nfc_dup: "الكارت ده مربوط بعميل تاني" }[sp.err ?? ""];
  return (
    <>
      <PageHead title={c.name}><Link href="/admin/customers" className="text-sm font-bold text-white/60">← رجوع</Link></PageHead>
      <Flash sp={sp} />{err && <p className="mb-4 rounded-xl bg-pink/20 p-3 text-sm font-bold text-pink">{err}</p>}
      <p className="mb-6 text-sm text-white/60"><span dir="ltr">{c.email} · {c.phone}</span> · سجّل {when(c.created_at)}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className={`${box} !bg-pink`}><p className="text-sm font-bold opacity-80">المحفظة</p><p className="text-3xl font-black">{money(c.balance, "ar")}</p></div>
        <div className={`${box} !bg-lemon text-ink`}><p className="text-sm font-bold opacity-80">النقاط</p><p className="text-3xl font-black">{c.points}</p></div>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <form action={adminWallet.bind(null, id)} className={`${box} space-y-3`}>
          <h2 className="font-black">💰 شحن / تعديل المحفظة</h2>
          <input name="amount" type="number" step="any" placeholder="المبلغ (سالب للخصم)" required className={inputCls} dir="ltr" />
          <select name="type" className={inputCls}><option value="topup">شحن (استلمت فلوس)</option><option value="adjust">تعديل / تصحيح</option></select>
          <input name="note" placeholder="ملاحظة (اختياري)" className={inputCls} />
          <button className="rounded-full bg-turq px-5 py-2 text-sm font-black text-ink">تنفيذ</button>
        </form>
        <form action={adminPoints.bind(null, id)} className={`${box} space-y-3`}>
          <h2 className="font-black">⭐ تعديل النقاط</h2>
          <input name="points" type="number" placeholder="عدد النقاط (سالب للخصم)" required className={inputCls} dir="ltr" />
          <button className="rounded-full bg-lemon px-5 py-2 text-sm font-black text-ink">تنفيذ</button>
        </form>
        <form action={adminCustomerSave.bind(null, id)} className={`${box} space-y-3`}>
          <h2 className="font-black">🔑 الحساب</h2>
          <input name="password" type="password" placeholder="كلمة سر جديدة (اختياري)" className={inputCls} dir="ltr" />
          <input name="nfc_uid" defaultValue={c.nfc_uid ?? ""} placeholder="UID كارت NFC (مثال 04A1B2C3D4E5F6)" className={inputCls} dir="ltr" autoComplete="off" />
          <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="email_verified" defaultChecked={!!c.email_verified} className="h-5 w-5 accent-pink" />الإيميل مؤكَّد{c.google_id ? " (جوجل)" : ""}</label>
          <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" name="active" defaultChecked={!!c.active} className="h-5 w-5 accent-pink" />الحساب مفعّل</label>
          <button className="rounded-full bg-pink px-5 py-2 text-sm font-black">حفظ</button>
        </form>
      </div>
      <div id="mail" className="mt-10 scroll-mt-6">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <h2 className="font-black">📧 الإيميلات المبعوتة للعميل</h2>
          <span className="text-xs text-white/50">{mails.length} رسالة · وصل {delivered} · مشكلة {bad}</span>
          <form action={refreshMailStatus.bind(null, id)} className="ms-auto"><button className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-bold">تحديث الحالة من Resend</button></form>
          {!c.email_verified && !c.google_id && <form action={adminResendVerify.bind(null, id)}><button className="rounded-full bg-lemon px-4 py-1.5 text-xs font-black text-ink">إعادة إرسال تأكيد الإيميل</button></form>}
        </div>
        {mails.length === 0 ? <p className="text-sm text-white/40">لسه مفيش إيميلات اتبعتت للعميل ده.</p> : (
          <ul className="space-y-2 text-sm">{mails.map((m) => (
            <li key={m.id} className="rounded-xl border border-white/10 p-3">
              <div className="flex flex-wrap items-center gap-2"><StatusPill ok={!!m.ok} status={m.status} />{m.kind && <span className="rounded bg-white/10 px-2 py-0.5 text-xs">{KIND[m.kind] ?? m.kind}</span>}<span className="font-bold">{m.subject}</span><span className="ms-auto text-xs text-white/30">{when(m.created_at)}</span></div>
              {m.status_at && m.status !== "sent" && <p className="mt-1 text-xs text-white/40">آخر تحديث للحالة: {when(m.status_at)}</p>}
              {m.error && <p className="mt-1 break-words text-xs text-pink" dir="ltr">{m.error}</p>}
              {!m.ok && m.error && mailHint(m.error) && <p className="mt-1 text-xs font-bold text-lemon">{mailHint(m.error)}</p>}
            </li>))}</ul>
        )}
      </div>
      <h2 className="mb-3 mt-10 font-black">الحجوزات</h2>
      <div className="overflow-x-auto rounded-2xl border border-white/10"><table className="w-full"><thead><tr><th className={th}>الكود</th><th className={th}>الفعالية</th><th className={th}>الإجمالي</th><th className={th}>الحالة</th><th className={th}>الوقت</th></tr></thead>
        <tbody>{orders.length === 0 && <tr><td className={`${td} text-white/40`} colSpan={5}>مفيش</td></tr>}{orders.map((o) => <tr key={o.id} className="border-t border-white/10"><td className={td}><Link href={`/admin/orders/${o.id}`} className="font-bold text-lemon" dir="ltr">{o.code}</Link></td><td className={td}>{o.title_en}</td><td className={td}>{money(o.total, "ar")}</td><td className={td}><Badge v={o.status} /></td><td className={td}>{when(o.created_at)}</td></tr>)}</tbody></table></div>
      <h2 className="mb-3 mt-10 font-black">حركة المحفظة</h2>
      <ul className="space-y-1 text-sm">{wtx.map((x, i) => <li key={i} className="flex justify-between gap-3 border-b border-white/5 py-1"><span>{x.type} · {x.note} <span className="text-white/30">{when(x.created_at)}</span></span><b dir="ltr" className={Number(x.amount) < 0 ? "text-pink" : "text-turq"}>{Number(x.amount)}</b></li>)}</ul>
    </>
  );
}
