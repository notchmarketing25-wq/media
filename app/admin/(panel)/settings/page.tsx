import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/content";
import { cfg, SECRET_KEYS } from "@/lib/cfg";
import { q } from "@/lib/db";
import { siteOrigin } from "@/lib/origin";
import { Flash, PageHead } from "@/components/admin";
import { inputCls } from "@/components/AdminForms";
import { SettingsTabs } from "@/components/SettingsTabs";
import { refreshMailStatus, saveSettings, sendTestMail } from "../../actions";
import { mailHint } from "@/lib/mail";
import { StatusPill } from "@/components/MailStatus";

type F = { k: string; label: string; help?: string; secret?: boolean; flag?: boolean; ltr?: boolean; opts?: string[][] };
const general: F[] = [
  { k: "loyalty_earn_pct", label: "نسبة نقاط الولاء (%)", help: "العميل بيكسب نقاط بنسبة من قيمة تذاكره (النقطة = 1 ج.م). الافتراضي 2. اكتب 0 لإيقافها" },
  { k: "hold_hours", label: "مدة حجز التذاكر المعلّقة (ساعات)", help: "الحجز اليدوي (InstaPay/تحويل…) بيحجز التذاكر المدة دي لحد ما تأكد الدفع. الافتراضي 24" },
  { k: "site_name", label: "اسم الموقع" }, { k: "whatsapp", label: "رقم واتساب (للتواصل)", help: "بالصيغة الدولية بدون + (مثال 201000000000)" }, { k: "email", label: "إيميل التواصل" },
  { k: "instagram", label: "Instagram (رابط)" }, { k: "facebook", label: "Facebook (رابط)" }, { k: "tiktok", label: "TikTok (رابط)" }, { k: "x", label: "X (رابط)" }, { k: "youtube", label: "YouTube (رابط)" },
];
export default async function Settings({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser("admin");
  const s = await getSettings(), c = await cfg(), origin = await siteOrigin();
  const logs = await q<{ channel: string; recipient: string; subject: string; ok: number; error: string; created_at: string; status: string | null; customer_id: number | null }>("SELECT channel,recipient,subject,ok,error,created_at,status,customer_id FROM mail_log ORDER BY id DESC LIMIT 30");
  const sp = await searchParams;
  const field = ({ k, label, help, secret, flag, opts }: F) => flag ? (
    <label key={k} className="flex items-center gap-3 rounded-xl border border-white/10 p-3 text-sm font-bold">
      <input type="hidden" name={`f_${k}`} value="1" /><input type="checkbox" name={k} defaultChecked={c[k] === "1"} className="h-5 w-5 accent-pink" />{label}
    </label>
  ) : (
    <label key={k} className="block"><span className="mb-1 block text-sm font-bold text-white/70">{label}</span>
      {opts ? (
        <select name={k} defaultValue={c[k] || opts[0][0]} className={inputCls}>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
      ) : secret ? (
        <>
          <input name={k} type="password" autoComplete="new-password" placeholder={c[k] ? "•••••••• (محفوظ — اكتب قيمة جديدة للتغيير)" : ""} dir="ltr" className={inputCls} />
          {c[k] && <span className="mt-1 flex items-center gap-2 text-xs text-white/50"><input type="checkbox" name={`clear_${k}`} className="accent-pink" />مسح القيمة المحفوظة</span>}
        </>
      ) : <input name={k} defaultValue={c[k] ?? s[k] ?? ""} dir="ltr" className={inputCls} />}
      {help && <span className="text-xs text-white/40">{help}</span>}
    </label>
  );
  const box = (title: string, desc: string, fields: F[], status?: boolean) => (
    <fieldset className="space-y-3 rounded-2xl border border-white/10 p-5">
      <legend className="px-2 text-sm font-black text-lemon">{title} {status !== undefined && <span className={`ms-2 rounded-full px-2 py-0.5 text-xs ${status ? "bg-turq text-ink" : "bg-white/10 text-white/50"}`}>{status ? "شغّال" : "مقفول"}</span>}</legend>
      <p className="text-xs text-white/50">{desc}</p>{fields.map(field)}
    </fieldset>
  );
  const sec = new Set<string>(SECRET_KEYS);
  void sec;
  return (
    <>
      <PageHead title="الإعدادات" />
      <Flash sp={await searchParams} />
      <form action={saveSettings} className="space-y-6" autoComplete="off">
        <SettingsTabs initial={sp.mt || sp.mtab ? "الإيميل" : undefined} tabs={[
{ id: "عام", label: "عام", icon: "⚙️", node: <>{box("عام", "", general)}</> },
{ id: "جوجل", label: "جوجل", icon: "🔑", on: c.google_enabled === "1" && !!c.google_client_id, node: <>{box("تسجيل الدخول بجوجل", `من Google Cloud Console ← APIs & Services ← Credentials ← OAuth client (Web). حط الرابط ده في Authorized redirect URIs: ${origin}/api/auth/google/callback`,
          [{ k: "google_enabled", label: "تفعيل الدخول بجوجل", flag: true }, { k: "google_client_id", label: "Client ID" }, { k: "google_client_secret", label: "Client Secret", secret: true }], c.google_enabled === "1" && !!c.google_client_id && !!c.google_client_secret)}</> },
{ id: "reCAPTCHA", label: "reCAPTCHA", icon: "🛡️", on: c.recaptcha_enabled === "1" && !!c.recaptcha_site_key, node: <>{box("reCAPTCHA (حماية من البوتات)", "من google.com/recaptcha/admin اعمل Site وأضف دومين موقعك، واختار هنا نفس النوع اللي عملته (لازم يتطابق وإلا هيظهر Invalid key type). v3 غير مرئي ومفيهوش مربع. بتتطبق على التسجيل والدخول واستعادة كلمة السر والنماذج.",
          [{ k: "recaptcha_enabled", label: "تفعيل reCAPTCHA", flag: true }, { k: "recaptcha_version", label: "نوع المفتاح", opts: [["v3", "v3 (غير مرئي — Score based)"], ["v2", "v2 (مربع أنا مش روبوت)"]] }, { k: "recaptcha_site_key", label: "Site key" }, { k: "recaptcha_secret", label: "Secret key", secret: true }], c.recaptcha_enabled === "1" && !!c.recaptcha_site_key && !!c.recaptcha_secret)}</> },
{ id: "الذكاء الاصطناعي", label: "الذكاء الاصطناعي", icon: "✨", on: c.ai_enabled === "1" && !!c.anthropic_key, node: <>{box("الذكاء الاصطناعي (Claude)", "مفتاح من console.anthropic.com. بيفعّل أزرار الترجمة والكتابة بالـ AI في الفعاليات والفئات والأخبار والإعلانات والباقات.",
          [{ k: "ai_enabled", label: "تفعيل الـ AI", flag: true }, { k: "anthropic_key", label: "Anthropic API key", secret: true }, { k: "ai_model", label: "الموديل", help: "اتركه فاضي للافتراضي (claude-sonnet-5-5)" }], c.ai_enabled === "1" && !!c.anthropic_key)}</> },
{ id: "الإيميل", label: "الإيميل", icon: "✉️", on: !!c.resend_key && !!c.mail_from, node: <>{box("الإيميل (Resend)", "من resend.com: اعمل API key وفعّل دومين الإرسال. الإيميل ده بيستخدم في تأكيد الحساب واستعادة كلمة السر وإرسال التذاكر.",
          [{ k: "resend_key", label: "Resend API key", secret: true }, { k: "resend_webhook_secret", label: "Webhook signing secret (اختياري — لتتبع التسليم/الارتداد)", secret: true, help: `من Resend ← Webhooks ← Add endpoint: ${origin}/api/webhooks/resend (فعّل أحداث email.delivered / bounced / complained / delivery_delayed) ثم انسخ Signing secret (whsec_...)` }, { k: "mail_from", label: "عنوان المرسل", help: "مثال: NOTCH Media <tickets@yourdomain.com>" },
            { k: "require_verify", label: "إلزام تأكيد الإيميل قبل الدخول (للحسابات الجديدة)", flag: true }, { k: "email_tickets", label: "إرسال التذاكر بالإيميل بعد الدفع", flag: true }], !!c.resend_key && !!c.mail_from)}</> },
{ id: "واتساب", label: "واتساب", icon: "💬", on: !!c.wa_token && !!c.wa_phone_id, node: <>{box("واتساب (Cloud API)", "من Meta for Developers ← WhatsApp. بدون قالب معتمد الرسائل بتوصل بس للي كلّمك خلال آخر 24 ساعة، فالأفضل تعمل Template معتمد (يستقبل 3 متغيرات: الاسم، الفعالية، رابط التذاكر).",
          [{ k: "wa_tickets", label: "إرسال رابط التذاكر بواتساب بعد الدفع", flag: true }, { k: "wa_token", label: "Access token", secret: true }, { k: "wa_phone_id", label: "Phone number ID" },
            { k: "wa_template", label: "اسم القالب (اختياري)" }, { k: "wa_template_lang", label: "لغة القالب", help: "مثال ar أو en_US (الافتراضي ar)" }], !!c.wa_token && !!c.wa_phone_id)}</> }
        ]} />
        <div id="email" className="mt-6 max-w-3xl space-y-3 rounded-2xl border border-turq/30 bg-turq/5 p-5">
          <h2 className="font-black">🧪 اختبار ربط الإيميل</h2>
          <p className="text-xs text-white/50">احفظ الإعدادات الأول، وبعدها اكتب إيميل واضغط «ابعت تجربة» وهتشوف النتيجة والسبب بالظبط.</p>
          {!c.resend_key && <p className="text-sm font-bold text-pink">⚠️ Resend API key فاضي</p>}
          {!c.mail_from && <p className="text-sm font-bold text-pink">⚠️ عنوان المرسل فاضي (مثال: NOTCH Media &lt;tickets@notch.services&gt;)</p>}
          <div className="flex flex-wrap gap-2">
            <input name="test_to" type="email" placeholder="your@email.com" dir="ltr" className={`${inputCls} !w-64`} />
            <button formAction={sendTestMail} className="rounded-full bg-turq px-5 py-2 text-sm font-black text-ink">ابعت تجربة</button>
            <button formAction={refreshMailStatus.bind(null, null)} className="rounded-full border border-white/20 px-5 py-2 text-sm font-bold">تحديث حالة آخر الرسائل</button>
          </div>
          {sp.mt === "ok" && <p className="rounded-xl bg-turq p-3 text-sm font-bold text-ink">✅ Resend قبل الرسالة وبعتها لـ {sp.mto}. لو ماوصلتش شوف Spam، وبعدين اضغط «تحديث الحالة».</p>}
          {sp.mt === "bad" && <p className="text-sm font-bold text-pink">اكتب إيميل صحيح.</p>}
          {sp.mt === "fail" && <div className="rounded-xl bg-pink/20 p-3 text-sm"><p className="font-black text-pink">❌ فشل الإرسال</p><p className="mt-1 break-words text-xs text-white/70" dir="ltr">{sp.me}</p>{mailHint(sp.me ?? "") && <p className="mt-2 font-bold text-lemon">{mailHint(sp.me ?? "")}</p>}</div>}
        </div>
        <button className="rounded-full bg-pink px-8 py-3 font-black">حفظ</button>
      </form>
      <h2 className="mb-3 mt-12 font-black">آخر رسائل الإيميل/واتساب</h2>
      {logs.length === 0 ? <p className="text-sm text-white/40">لسه مفيش رسائل اتبعتت.</p> : (
        <ul className="max-w-3xl space-y-2 text-sm">{logs.map((l, i) => (
          <li key={i} className="rounded-xl border border-white/10 p-3">
            <div className="flex flex-wrap items-center gap-2"><StatusPill ok={!!l.ok} status={l.status} /><span className="text-white/50">{l.channel}</span><span dir="ltr" className="font-bold">{l.recipient}</span>
              {l.customer_id && <a href={`/admin/customers/${l.customer_id}#mail`} className="text-xs text-lemon">ملف العميل</a>}<span className="ms-auto text-xs text-white/30">{l.created_at}</span></div>
            <p className="mt-1 text-white/70">{l.subject}</p>
            {l.error && <p className="mt-1 break-words text-xs text-pink" dir="ltr">{l.error}</p>}
            {!l.ok && l.error && mailHint(l.error) && <p className="mt-1 text-xs font-bold text-lemon">{mailHint(l.error)}</p>}
          </li>))}</ul>
      )}
    </>
  );
}
