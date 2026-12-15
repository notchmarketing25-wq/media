// ⚠️ محوّل Fawaterk — مكتوب حسب API v2 المعروف (createInvoiceLink + webhook بـ hashKey)،
// ولم يُجرَّب على حساب حقيقي ولم أتمكن من قراءة التوثيق الرسمي من هنا.
// جرّبه في وضع Test (FAWATERK_BASE_URL للـ staging) قبل أي بيع حقيقي. كل webhook بيتسجل في جدول payment_events.
import { createHmac, timingSafeEqual } from "node:crypto";

const base = () => (process.env.FAWATERK_BASE_URL || "https://app.fawaterk.com/api/v2").replace(/\/$/, "");
export const fawaterkEnabled = () => !!process.env.FAWATERK_API_KEY && !!process.env.FAWATERK_VENDOR_KEY;

export type InvoiceInput = {
  orderCode: string; total: number; name: string; email: string; phone: string;
  items: { name: string; price: number; quantity: number }[]; siteUrl: string; locale: string; backPath?: string;
};

export async function createInvoice(i: InvoiceInput): Promise<{ url: string; invoiceId: string }> {
  const [first, ...rest] = i.name.trim().split(/\s+/);
  const back = `${i.siteUrl}${i.backPath ?? `/${i.locale}/order/${i.orderCode}`}`;
  const res = await fetch(`${base()}/createInvoiceLink`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.FAWATERK_API_KEY}` },
    body: JSON.stringify({
      cartTotal: i.total.toFixed(2),
      currency: "EGP",
      customer: { first_name: first || "Customer", last_name: rest.join(" ") || "-", email: i.email, phone: i.phone, address: "-" },
      redirectionUrls: { successUrl: back, failUrl: back, pendingUrl: back },
      cartItems: i.items.map((x) => ({ name: x.name, price: x.price.toFixed(2), quantity: String(x.quantity) })),
      payLoad: { order_code: i.orderCode },
      sendEmail: false,
    }),
    signal: AbortSignal.timeout(15000),
  });
  const j = await res.json().catch(() => null);
  const url = j?.data?.url, id = j?.data?.invoiceId ?? j?.data?.invoice_id;
  if (!res.ok || !url || !id) throw new Error(`Fawaterk createInvoice failed: ${res.status} ${JSON.stringify(j)?.slice(0, 300)}`);
  return { url, invoiceId: String(id) };
}

// التحقق من توقيع الـ webhook: HMAC-SHA256 على InvoiceId/InvoiceKey/PaymentMethod بمفتاح الـ Vendor
export function verifyHash(p: { invoice_id?: string | number; invoice_key?: string; payment_method?: string; hashKey?: string }): boolean {
  const key = process.env.FAWATERK_VENDOR_KEY;
  if (!key || !p.hashKey) return false;
  const expected = createHmac("sha256", key).update(`InvoiceId=${p.invoice_id}&InvoiceKey=${p.invoice_key}&PaymentMethod=${p.payment_method}`).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(String(p.hashKey).toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
}
