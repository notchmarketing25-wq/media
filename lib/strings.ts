// نصوص المزايا الجديدة (ثنائية اللغة)
export const S = {
  en: {
    slide: { event: "Featured event", news: "News", book: "Book now", details: "Details", read: "Read more", price: "Price range", prev: "Previous", next: "Next", egp: "EGP" },
    nav: { past: "Past work", sponsors: "Sponsors", login: "Log in", account: "My account" },
    ev: { addCal: "Add to calendar", google: "Google Calendar", ics: "Apple / Outlook (.ics)", share: "Share", copied: "Link copied", entry: "Entry requirements", facilities: "Facilities", from: "From", pastTitle: "Our past work", pastSub: "A look back at the events we've delivered.", pastEmpty: "Nothing here yet.", opensOn: "Booking opens on", salesEnded: "Booking has closed for this event." },
    acc: {
      google: "Continue with Google", or: "or", forgot: "Forgot password?", forgotHint: "Enter your email and we'll send you a reset link.", sendReset: "Send reset link", resetSent: "If an account exists for that email, a reset link is on its way.",
      newPassword: "Set a new password", savePassword: "Save password", checkMail: "Check your inbox to confirm your email, then log in.", resend: "Resend confirmation email", confirmEmail: "Confirm your email", confirmBtn: "Confirm my email",
      msgVerified: "Email confirmed. You can log in now.", msgReset: "Password updated. Log in with your new password.",
      login: "Log in", register: "Create account", logout: "Log out", email: "Email", password: "Password", name: "Full name", phone: "Mobile number", next: "Continue",
      noAcc: "No account?", haveAcc: "Already have an account?", hello: "Hello", wallet: "Wallet", points: "Points", pointsHint: "1 point = EGP 1 off (up to 50% of tickets)",
      upcoming: "Upcoming tickets", past: "Past tickets", orders: "My bookings", noTickets: "No tickets yet.", noOrders: "No bookings yet.", walletTx: "Wallet activity", pointsTx: "Points activity", none: "Nothing yet.",
      transfer: "Transfer", transferTo: "Recipient's email or mobile (must have an account)", send: "Send ticket", cancel: "Cancel booking & refund to wallet", cancelConfirm: "Cancel this booking? The refund goes to your wallet (the service fee isn't refundable).",
      msgCancelled: "Booking cancelled. The refund was added to your wallet.", msgTransferred: "Ticket transferred to", viewOrder: "Open booking",
      tx: { topup: "Top-up", purchase: "Purchase", refund: "Refund", adjust: "Adjustment" }, pt: { earn: "Earned", redeem: "Used", release: "Returned", reverse: "Withdrawn", adjust: "Adjustment" },
      errors: { INVALID: "Please check your details", WEAK: "Password must be at least 8 characters", EXISTS: "An account with this email already exists", BAD: "Wrong email or password", LOCKED: "Too many attempts. Try again in 15 minutes.", TOO_LATE: "It's too late for this action on this event", NOT_ELIGIBLE: "This action isn't available for this booking/ticket", RECIPIENT: "No account found for that email/mobile", SELF: "You can't transfer a ticket to yourself", CAPTCHA: "Please complete the reCAPTCHA check", UNVERIFIED: "Please confirm your email first. Check your inbox.", TOKEN: "This link is invalid or expired.", GOOGLE: "Google sign-in failed. Try again.", DISABLED: "This account is disabled." },
      payBalance: "Pay from wallet", usePoints: "Use my points", saved: "off", loginHint: "Log in to pay from your wallet and earn points",
    },
    sp: {
      title: "Become a sponsor", sub: "Put your brand in front of our audience across events, news and the website.", monthly: "/ month", yearly: "/ year", request: "Request this package",
      form: { company: "Company", contact: "Contact name", phone: "Phone", email: "Email", send: "Send request", thanks: "Thanks! We'll contact you shortly.", err: "Please fill in company, name and phone." },
      our: "Our sponsors", portal: "Sponsor portal", welcome: "Welcome", pkg: "Your package", status: { lead: "Request received", active: "Active", ended: "Ended" },
      logo: "Brand logo", uploadLogo: "Upload logo", assets: "Campaign materials", uploadAsset: "Upload material", uploaded: "Uploaded ✓", valid: "Valid", notFound: "Portal link is not valid.",
    },
  },
  ar: {
    slide: { event: "فعالية مميزة", news: "خبر", book: "احجز الآن", details: "التفاصيل", read: "اقرأ المزيد", price: "نطاق السعر", prev: "السابق", next: "التالي", egp: "ج.م" },
    nav: { past: "أعمالنا السابقة", sponsors: "الرعاة", login: "دخول", account: "حسابي" },
    ev: { addCal: "أضف للتقويم", google: "Google Calendar", ics: "Apple / Outlook (.ics)", share: "مشاركة", copied: "تم نسخ الرابط", entry: "شروط الدخول", facilities: "المرافق", from: "من", pastTitle: "أعمالنا السابقة", pastSub: "نظرة على الفعاليات اللي نفّذناها.", pastEmpty: "لسه مفيش أعمال.", opensOn: "الحجز يفتح يوم", salesEnded: "الحجز اتقفل للفعالية دي." },
    acc: {
      google: "المتابعة بجوجل", or: "أو", forgot: "نسيت كلمة السر؟", forgotHint: "اكتب إيميلك وهنبعتلك رابط لتغيير كلمة السر.", sendReset: "ابعت رابط التغيير", resetSent: "لو فيه حساب بالإيميل ده، رابط التغيير في طريقه ليك.",
      newPassword: "كلمة سر جديدة", savePassword: "حفظ كلمة السر", checkMail: "شوف الإيميل وأكّد حسابك، وبعدها سجّل دخول.", resend: "ابعت إيميل التأكيد تاني", confirmEmail: "تأكيد الإيميل", confirmBtn: "أكّد إيميلي",
      msgVerified: "تم تأكيد الإيميل. تقدر تسجّل دخول دلوقتي.", msgReset: "تم تغيير كلمة السر. سجّل دخول بالجديدة.",
      login: "دخول", register: "إنشاء حساب", logout: "خروج", email: "الإيميل", password: "كلمة السر", name: "الاسم", phone: "رقم الموبايل", next: "متابعة",
      noAcc: "معندكش حساب؟", haveAcc: "عندك حساب؟", hello: "أهلاً", wallet: "المحفظة", points: "النقاط", pointsHint: "النقطة = 1 ج.م خصم (لحد 50% من سعر التذاكر)",
      upcoming: "تذاكري القادمة", past: "تذاكر سابقة", orders: "حجوزاتي", noTickets: "مفيش تذاكر لسه.", noOrders: "مفيش حجوزات لسه.", walletTx: "حركة المحفظة", pointsTx: "حركة النقاط", none: "مفيش حاجة لسه.",
      transfer: "تحويل", transferTo: "إيميل أو موبايل المستلم (لازم يكون عنده حساب)", send: "حوّل التذكرة", cancel: "إلغاء الحجز وإرجاع الفلوس للمحفظة", cancelConfirm: "إلغاء الحجز؟ الفلوس هترجع لمحفظتك (رسوم الخدمة مش بترجع).",
      msgCancelled: "تم إلغاء الحجز ورجّعنا الفلوس لمحفظتك.", msgTransferred: "تم تحويل التذكرة إلى", viewOrder: "فتح الحجز",
      tx: { topup: "شحن", purchase: "شراء", refund: "استرداد", adjust: "تعديل" }, pt: { earn: "مكتسبة", redeem: "مستخدمة", release: "مرتجعة", reverse: "مسحوبة", adjust: "تعديل" },
      errors: { INVALID: "راجع بياناتك", WEAK: "كلمة السر لازم 8 حروف على الأقل", EXISTS: "فيه حساب بنفس الإيميل", BAD: "الإيميل أو كلمة السر غلط", LOCKED: "محاولات كتير. جرّب بعد 15 دقيقة.", TOO_LATE: "فات الوقت المسموح لده في الفعالية دي", NOT_ELIGIBLE: "الإجراء ده مش متاح للحجز/التذكرة دي", RECIPIENT: "مفيش حساب بالإيميل/الموبايل ده", SELF: "مينفعش تحوّل تذكرة لنفسك", CAPTCHA: "تأكد إنك مش روبوت (reCAPTCHA)", UNVERIFIED: "أكّد إيميلك الأول. شوف صندوق الوارد.", TOKEN: "الرابط غير صالح أو انتهت صلاحيته.", GOOGLE: "فشل الدخول بجوجل. جرّب تاني.", DISABLED: "الحساب ده موقوف." },
      payBalance: "الدفع من المحفظة", usePoints: "استخدم نقاطي", saved: "خصم", loginHint: "سجّل دخول عشان تدفع من محفظتك وتكسب نقاط",
    },
    sp: {
      title: "كن راعياً", sub: "وصّل علامتك لجمهورنا عبر الفعاليات والأخبار والموقع.", monthly: "/ شهر", yearly: "/ سنة", request: "اطلب الباقة دي",
      form: { company: "الشركة", contact: "اسم المسؤول", phone: "الموبايل", email: "الإيميل", send: "إرسال الطلب", thanks: "شكراً! هنتواصل معاك قريب.", err: "من فضلك اكتب الشركة والاسم والموبايل." },
      our: "رعاتنا", portal: "بوابة الراعي", welcome: "أهلاً", pkg: "باقتك", status: { lead: "تم استلام الطلب", active: "فعّالة", ended: "منتهية" },
      logo: "لوجو الشركة", uploadLogo: "ارفع اللوجو", assets: "مواد الحملة", uploadAsset: "ارفع مادة", uploaded: "تم الرفع ✓", valid: "ساري", notFound: "رابط البوابة غير صحيح.",
    },
  },
} as const;
export const str = (l: "ar" | "en") => S[l];
