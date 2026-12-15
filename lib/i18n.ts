export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];
export const isLocale = (l: string): l is Locale => (locales as readonly string[]).includes(l);

export const dict = {
  ar: {
    brandLine: "إعلانات · فعاليات · أخبار",
    nav: { home: "الرئيسية", events: "الفعاليات", news: "الأخبار", advertise: "أعلن معنا", about: "من نحن" },
    hero: {
      eyebrow: "NOTCH MEDIA",
      title: "كل اللي بيحصل. في مكان واحد.",
      sub: "إعلانات بتوصل، فعاليات تستاهل، وأخبار أول بأول — من نوتش ميديا.",
      cta1: "شوف الفعاليات",
      cta2: "أعلن معنا",
    },
    sections: {
      ads: "مساحة إعلانية",
      events: "فعاليات قادمة",
      news: "آخر الأخبار",
      details: "تفاصيل",
      all: "عرض الكل",
      sponsored: "إعلان",
    },
    detail: { when: "الموعد", where: "المكان", category: "التصنيف", back: "رجوع", book: "تواصل للحجز", tickets: "احجز تذكرتك", share: "شارك" },
    advertise: {
      title: "أعلن مع نوتش ميديا",
      sub: "اوصل لجمهورك عبر بانرات الموقع، الأخبار، والفعاليات.",
      plans: [
        { name: "بانر رئيسي", desc: "أعلى الصفحة الرئيسية لمدة أسبوع", color: "pink" },
        { name: "خبر برعاية", desc: "خبر أو مقال مكتوب باسم علامتك", color: "lemon" },
        { name: "رعاية فعالية", desc: "لوجو واسم علامتك على فعالية كاملة", color: "turq" },
      ],
      cta: "اطلب عرض سعر على واتساب",
      form: { title: "أو سيب بياناتك ونكلمك", name: "الاسم", phone: "رقم الموبايل", message: "تفاصيل الإعلان (اختياري)", send: "إرسال", thanks: "وصلنا طلبك. هنتواصل معاك قريب ✅", err: "من فضلك اكتب الاسم ورقم الموبايل" },
      empty: "",
      msg: "أهلاً نوتش ميديا، عايز أعرف تفاصيل الإعلانات.",
    },
    about: {
      title: "من نحن",
      body: [
        "نوتش ميديا منصة إعلام وإعلانات وفعاليات. بنجمع الخبر والحدث والإعلان في مكان واحد.",
        "شعارنا مبني على حرف N مدمج مع كلاكيت وعدسة كاميرا — تعبير عن الإعلام والأخبار بشكل عصري وبسيط.",
      ],
    },
    footer: { rights: "جميع الحقوق محفوظة", contact: "تواصل معنا" },
    empty: { events: "مفيش فعاليات حالياً", news: "مفيش أخبار حالياً" },
    lang: "English",
  },
  en: {
    brandLine: "Ads · Events · News",
    nav: { home: "Home", events: "Events", news: "News", advertise: "Advertise", about: "About" },
    hero: {
      eyebrow: "NOTCH MEDIA",
      title: "Everything happening. One place.",
      sub: "Ads that land, events worth going to, and news as it breaks — by Notch Media.",
      cta1: "Browse events",
      cta2: "Advertise with us",
    },
    sections: {
      ads: "Ad space",
      events: "Upcoming events",
      news: "Latest news",
      details: "Details",
      all: "View all",
      sponsored: "Ad",
    },
    detail: { when: "When", where: "Where", category: "Category", back: "Back", book: "Contact to book", tickets: "Get tickets", share: "Share" },
    advertise: {
      title: "Advertise with Notch Media",
      sub: "Reach your audience through site banners, news and events.",
      plans: [
        { name: "Hero banner", desc: "Top of the home page for one week", color: "pink" },
        { name: "Sponsored story", desc: "An article written under your brand", color: "lemon" },
        { name: "Event sponsorship", desc: "Your logo and name on a full event", color: "turq" },
      ],
      cta: "Request a quote on WhatsApp",
      form: { title: "Or leave your details and we'll call you", name: "Name", phone: "Phone", message: "Ad details (optional)", send: "Send", thanks: "Got it. We'll contact you soon ✅", err: "Please enter your name and phone" },
      empty: "",
      msg: "Hi Notch Media, I'd like details about advertising.",
    },
    about: {
      title: "About",
      body: [
        "Notch Media is a media, advertising and events platform — news, events and ads in one place.",
        "Our mark merges the letter N with a clapperboard and a camera lens — a modern, minimal nod to media and news.",
      ],
    },
    footer: { rights: "All rights reserved", contact: "Contact us" },
    empty: { events: "No events right now", news: "No news yet" },
    lang: "عربي",
  },
};
export const t = (l: Locale) => dict[l];
