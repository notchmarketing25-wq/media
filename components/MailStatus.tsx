const L: Record<string, [string, string]> = {
  sent: ["اتبعت لـ Resend", "bg-white/15 text-white"],
  delivered: ["وصل ✓", "bg-turq text-ink"],
  opened: ["اتفتح 👁", "bg-turq text-ink"],
  delayed: ["متأخر", "bg-lemon text-ink"],
  bounced: ["ارتد ✗", "bg-pink text-white"],
  complained: ["اتبلّغ سبام", "bg-pink text-white"],
  failed: ["فشل ✗", "bg-pink text-white"],
};
export function StatusPill({ ok, status }: { ok: boolean; status?: string | null }) {
  const [t, cls] = L[status ?? (ok ? "sent" : "failed")] ?? L.sent;
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-black ${cls}`}>{t}</span>;
}
