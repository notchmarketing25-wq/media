import { statusLabels } from "@/lib/resources";

export function PageHead({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-5"><h1 className="text-2xl font-black md:text-3xl">{title}</h1><div className="flex flex-wrap gap-3">{children}</div></div>;
}
export function Flash({ sp }: { sp: Record<string, string | undefined> }) {
  const msg = sp.saved ? "تم الحفظ ✅" : sp.deleted ? "تم الحذف 🗑️" : null;
  return msg ? <p className="mb-6 rounded-xl bg-turq/20 p-3 text-sm font-bold text-turq">{msg}</p> : null;
}
const tone: Record<string, string> = { published: "bg-turq text-ink", active: "bg-turq text-ink", draft: "bg-lemon text-ink", paused: "bg-lemon text-ink", archived: "bg-white/20", new: "bg-pink", contacted: "bg-lemon text-ink", closed: "bg-white/20" };
export function Badge({ v }: { v: string }) {
  return <span className={`rounded-full px-3 py-0.5 text-xs font-black ${tone[v] ?? "bg-white/20"}`}>{statusLabels[v] ?? v}</span>;
}
export const btn = "rounded-full bg-pink px-5 py-2 text-sm font-black";
export const th = "px-4 py-3 text-start text-xs font-black uppercase tracking-wider text-white/50";
export const td = "px-4 py-3 text-sm";
export const when = (s: string | null) => (s ? s.slice(0, 16).replace("T", " ") : "—");
