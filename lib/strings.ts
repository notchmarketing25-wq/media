// نصوص المزايا الجديدة (ثنائية اللغة)
export const S = {
  en: {
    nav: { past: "Past work", sponsors: "Sponsors", login: "Log in", account: "My account" },
    ev: { addCal: "Add to calendar", google: "Google Calendar", ics: "Apple / Outlook (.ics)", share: "Share", copied: "Link copied", entry: "Entry requirements", facilities: "Facilities", from: "From", pastTitle: "Our past work", pastSub: "A look back at the events we've delivered.", pastEmpty: "Nothing here yet." },
    sp: {
      title: "Become a sponsor", sub: "Put your brand in front of our audience across events, news and the website.", monthly: "/ month", yearly: "/ year", request: "Request this package",
      form: { company: "Company", contact: "Contact name", phone: "Phone", email: "Email", send: "Send request", thanks: "Thanks! We'll contact you shortly.", err: "Please fill in company, name and phone." },
      our: "Our sponsors", portal: "Sponsor portal", welcome: "Welcome", pkg: "Your package", status: { lead: "Request received", active: "Active", ended: "Ended" },
      logo: "Brand logo", uploadLogo: "Upload logo", assets: "Campaign materials", uploadAsset: "Upload material", uploaded: "Uploaded ✓", valid: "Valid", notFound: "Portal link is not valid.",
    },
  },
  ar: {
    nav: { past: "أعمالنا السابقة", sponsors: "الرعاة", login: "دخول", account: "حسابي" },
    ev: { addCal: "أضف للتقويم", google: "Google Calendar", ics: "Apple / Outlook (.ics)", share: "مشاركة", copied: "تم نسخ الرابط", entry: "شروط الدخول", facilities: "المرافق", from: "من", pastTitle: "أعمالنا السابقة", pastSub: "نظرة على الفعاليات اللي نفّذناها.", pastEmpty: "لسه مفيش أعمال." },
    sp: {
      title: "كن راعياً", sub: "وصّل علامتك لجمهورنا عبر الفعاليات والأخبار والموقع.", monthly: "/ شهر", yearly: "/ سنة", request: "اطلب الباقة دي",
      form: { company: "الشركة", contact: "اسم المسؤول", phone: "الموبايل", email: "الإيميل", send: "إرسال الطلب", thanks: "شكراً! هنتواصل معاك قريب.", err: "من فضلك اكتب الشركة والاسم والموبايل." },
      our: "رعاتنا", portal: "بوابة الراعي", welcome: "أهلاً", pkg: "باقتك", status: { lead: "تم استلام الطلب", active: "فعّالة", ended: "منتهية" },
      logo: "لوجو الشركة", uploadLogo: "ارفع اللوجو", assets: "مواد الحملة", uploadAsset: "ارفع مادة", uploaded: "تم الرفع ✓", valid: "ساري", notFound: "رابط البوابة غير صحيح.",
    },
  },
} as const;
export const str = (l: "ar" | "en") => S[l];
