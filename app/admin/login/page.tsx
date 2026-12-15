import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { LoginForm } from "@/components/AdminForms";
import { Logo } from "@/components/Logo";

export default async function LoginPage() {
  if (await getUser()) redirect("/admin");
  return (
    <main className="flex min-h-screen items-center justify-center p-5">
      <div className="w-full max-w-sm rounded-3xl border border-white/10 bg-white/[0.03] p-8">
        <Logo className="mx-auto mb-6 h-20" label="#EE1F6F" />
        <h1 className="mb-6 text-center text-xl font-black">لوحة تحكم NOTCH Media</h1>
        <LoginForm />
      </div>
    </main>
  );
}
