import { requireUser } from "@/lib/auth";
import { logout } from "../actions";
import { resources } from "@/lib/resources";
import { one } from "@/lib/db";
import { MobileTables } from "@/components/MobileTables";
import { AdminNav, type NavGroup } from "@/components/AdminNav";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const pendingOrders = (await one<{ c: number }>("SELECT COUNT(*) c FROM orders WHERE status='pending' AND hold_expires_at>NOW()"))?.c ?? 0;
  const newLeads = (await one<{ c: number }>("SELECT COUNT(*) c FROM leads WHERE status='new'"))?.c ?? 0;
  const R = (k: string) => resources[k];
  const groups: NavGroup[] = [
    { title: "نظرة عامة", items: [{ href: "/admin", label: "الرئيسية", icon: "dashboard" }] },
    { title: "المحتوى", items: [
      { href: "/admin/events", label: R("events").label, icon: "mic" }, { href: "/admin/news", label: R("news").label, icon: "news" },
      { href: "/admin/ads", label: R("ads").label, icon: "megaphone" }, { href: "/admin/categories", label: R("categories").label, icon: "tag" }, { href: "/admin/organizers", label: R("organizers").label, icon: "building" },
      { href: "/admin/media", label: "مكتبة الصور", icon: "image" }] },
    { title: "المبيعات والحضور", items: [
      { href: "/admin/orders", label: "الحجوزات", icon: "ticket", n: pendingOrders }, { href: "/admin/boxoffice", label: "شباك البيع", icon: "cash" },
      { href: "/admin/checkin", label: "تسجيل دخول الحضور", icon: "scan" }, { href: "/admin/customers", label: "العملاء", icon: "user" }] },
    { title: "الرعاة والمعلنين", items: [
      { href: "/admin/sponsor_packages", label: R("sponsor_packages").label, icon: "award" }, { href: "/admin/sponsors", label: R("sponsors").label, icon: "handshake" },
      { href: "/admin/leads", label: "طلبات المعلنين", icon: "inbox", n: newLeads }] },
    { title: "النظام", items: [
      { href: "/admin/activity", label: "سجل النشاط", icon: "history" },
      ...(user.role === "admin" ? [{ href: "/admin/users", label: "المستخدمون", icon: "users" }, { href: "/admin/backup", label: "النسخ الاحتياطي", icon: "download" }, { href: "/admin/settings", label: "الإعدادات", icon: "settings" }] : []),
      { href: "/admin/account", label: "حسابي", icon: "key" }] },
  ];
  return (
    <div className="min-h-screen lg:flex">
      <AdminNav groups={groups} user={{ name: user.name, role: user.role }} logoutAction={logout} />
      <MobileTables />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-10"><div className="mx-auto w-full max-w-[1400px]">{children}</div></main>
    </div>
  );
}
