# NOTCH Media

موقع **NOTCH Media** — إعلانات · فعاليات · أخبار · تفاصيل. عربي (RTL) + English.
Next.js 15 + Tailwind. الهوية: Electric Pink `#EE1F6F` · Lemon `#F0EA1E` · Turquoise `#6EC9C4` · Black `#0D0F0E`.

## تشغيل محلي
```bash
npm install
cp .env.example .env.local   # عدّل رقم الواتساب
npm run dev
```

## النشر على Hostinger (أسهل طريقة — من GitHub)
> يحتاج خطة **Business Web Hosting** أو **Cloud** (فيها Node.js Web Apps).

1. ارفع المشروع على GitHub (الريبو ده نفسه).
2. hPanel ← **Websites** ← **Add Website** ← **Node.js Apps** ← **Import Git Repository** واربط حساب GitHub واختار الريبو والـ branch.
3. هوستنجر هيكتشف Next.js تلقائياً. تأكد من الإعدادات:
   - Build command: `npm run build`
   - Start command: `npm start`
   - Node version: `20` أو `22`
4. من **Environment variables** ضيف:
   - `NEXT_PUBLIC_WHATSAPP` = رقمك بالصيغة الدولية بدون + (مثال `201000000000`)
   - `NEXT_PUBLIC_EMAIL` = إيميل التواصل
   - `NEXT_PUBLIC_SITE_URL` = دومينك (مثال `https://notchmedia.com`)
5. اضغط **Deploy**. أي `git push` بعد كده بيعمل نشر تلقائي.
6. اربط الدومين من hPanel ← Domains، والـ SSL بيتفعّل تلقائياً.

> ملاحظة: متغيرات `NEXT_PUBLIC_*` بتتدمج وقت الـ build، فلو غيّرتها اعمل **Redeploy**.

## تعديل المحتوى
كل الإعلانات والفعاليات والأخبار في `lib/data.ts`، والنصوص في `lib/i18n.ts`. عدّل واعمل push وهينشر لوحده.
