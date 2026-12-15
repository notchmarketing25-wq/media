"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { one, run } from "@/lib/db";
import { closeOrder, createOrder } from "@/lib/tickets";
import { createInvoice } from "@/lib/fawaterk";
import { getCustomer } from "@/lib/customer";
import { scheduleDelivery } from "@/lib/deliver";

export async function createOrderAction(slug: string, locale: string, _prev: unknown, fd: FormData): Promise<{ error: string } | null> {
  const loc = locale === "ar" ? "ar" : "en";
  let items: { tierId: number; qty: number }[] = [];
  try { items = JSON.parse(String(fd.get("items") || "[]")); } catch { /* empty */ }
  const me = await getCustomer();
  if (!me) return { error: "LOGIN" }; // الحجز بحساب فقط
  const res = await createOrder({
    slug, locale: loc, items, name: String(fd.get("name") || ""), email: String(fd.get("email") || ""),
    phone: String(fd.get("phone") || ""), method: String(fd.get("method") || ""), honeypot: String(fd.get("website") || ""),
    customerId: me?.id ?? null, usePoints: !!fd.get("use_points"),
  });
  if ("error" in res) return { error: res.error };

  if (res.online) {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    const site = process.env.NEXT_PUBLIC_SITE_URL || `${h.get("x-forwarded-proto") ?? "https"}://${host}`;
    const o = await one<{ id: number; name: string; email: string; phone: string; total: number }>("SELECT id,name,email,phone,total FROM orders WHERE code=?", [res.code]);
    const its = await (await import("@/lib/db")).q<{ tier_name: string; qty: number; unit_price: number }>("SELECT tier_name,qty,unit_price FROM order_items WHERE order_id=?", [o!.id]);
    let url: string;
    try {
      const inv = await createInvoice({
        orderCode: res.code, total: Number(o!.total), name: o!.name, email: o!.email, phone: o!.phone, siteUrl: site.replace(/\/$/, ""), locale: loc,
        items: its.map((i) => ({ name: i.tier_name, price: Number(i.unit_price), quantity: i.qty })),
      });
      await run("UPDATE orders SET gateway_ref=? WHERE id=?", [inv.invoiceId, o!.id]);
      url = inv.url;
    } catch (e) {
      console.error("[fawaterk]", e instanceof Error ? e.message : e);
      await closeOrder(o!.id, "cancelled");
      return { error: "PAYMENT" };
    }
    redirect(url);
  }
  if (res.status === "paid") { const o = await one<{ id: number }>("SELECT id FROM orders WHERE code=?", [res.code]); if (o) await scheduleDelivery(o.id); }
  redirect(`/${loc}/order/${res.code}`);
}
