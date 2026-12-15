// طرق الدفع المتاحة لكل فعالية (الأدمن يختار منها لكل فعالية)
export const PAY_METHODS = [
  { key: "fawaterk", en: "Pay online (card / wallet / Fawry)", ar: "دفع أونلاين (كارت / محفظة / فوري)", online: true },
  { key: "instapay", en: "InstaPay transfer", ar: "تحويل InstaPay", online: false },
  { key: "wallet", en: "Mobile wallet transfer", ar: "تحويل محفظة (فودافون كاش…)", online: false },
  { key: "bank", en: "Bank transfer", ar: "تحويل بنكي", online: false },
  { key: "balance", en: "Wallet balance", ar: "رصيد المحفظة", online: false },
  { key: "cash", en: "Pay cash (arranged with us)", ar: "كاش (بالاتفاق معنا)", online: false },
] as const;
export type PayKey = (typeof PAY_METHODS)[number]["key"];
export const payLabel = (k: string, l: "ar" | "en") => PAY_METHODS.find((m) => m.key === k)?.[l] ?? k;
export const money = (n: number | string, l: "ar" | "en") => {
  const v = Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
  return l === "ar" ? `${v} ج.م` : `EGP ${v}`;
};
