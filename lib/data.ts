// بيانات تجريبية — عدّلها هنا مباشرة. (لاحقاً ممكن تتنقل لقاعدة بيانات بدون تغيير الصفحات)
import type { Locale } from "./i18n";
type L = Record<Locale, string>;

export type EventItem = { slug: string; title: L; desc: L; date: string; venue: L; category: L; color: "pink" | "lemon" | "turq" };
export type NewsItem = { slug: string; title: L; excerpt: L; body: L; date: string; category: L; color: "pink" | "lemon" | "turq" };
export type Ad = { id: string; title: L; text: L; href: string; color: "pink" | "lemon" | "turq" };

export const events: EventItem[] = [
  { slug: "night-live-cairo", title: { ar: "ليلة لايف في القاهرة", en: "Live Night Cairo" }, desc: { ar: "حفل موسيقي حي بأصوات جديدة من المشهد المصري.", en: "A live concert featuring fresh voices from Egypt's scene." }, date: "2027-01-15T20:00:00", venue: { ar: "ساقية الصاوي، الزمالك", en: "El Sawy Culturewheel, Zamalek" }, category: { ar: "موسيقى", en: "Music" }, color: "pink" },
  { slug: "stand-up-night", title: { ar: "ستاند أب نايت", en: "Stand-Up Night" }, desc: { ar: "عرض كوميدي بمشاركة نخبة من الكوميديانات.", en: "A comedy show with top stand-up comedians." }, date: "2027-01-22T21:00:00", venue: { ar: "المسرح الصغير، وسط البلد", en: "Small Theatre, Downtown" }, category: { ar: "كوميدي", en: "Comedy" }, color: "lemon" },
  { slug: "creators-summit", title: { ar: "قمة صنّاع المحتوى", en: "Creators Summit" }, desc: { ar: "يوم كامل من الورش واللقاءات لصنّاع المحتوى.", en: "A full day of workshops and talks for creators." }, date: "2027-02-05T10:00:00", venue: { ar: "مركز المؤتمرات، التجمع", en: "Conference Center, New Cairo" }, category: { ar: "ورش", en: "Workshop" }, color: "turq" },
];

export const news: NewsItem[] = [
  { slug: "notch-media-launch", title: { ar: "انطلاق نوتش ميديا", en: "Notch Media Launches" }, excerpt: { ar: "منصة جديدة تجمع الإعلانات والفعاليات والأخبار.", en: "A new platform bringing ads, events and news together." }, body: { ar: "تعلن نوتش ميديا عن إطلاق منصتها الجديدة لتجمع الإعلانات والفعاليات والأخبار في مكان واحد، بهوية بصرية جريئة وتجربة سريعة على الموبايل.", en: "Notch Media is launching its new platform, bringing ads, events and news together with a bold visual identity and a fast mobile-first experience." }, date: "2026-12-10", category: { ar: "الشركة", en: "Company" }, color: "pink" },
  { slug: "events-season", title: { ar: "موسم الفعاليات الشتوي", en: "Winter Events Season" }, excerpt: { ar: "أبرز الحفلات والعروض القادمة.", en: "The biggest upcoming shows and concerts." }, body: { ar: "موسم الشتاء حافل بالحفلات والعروض. تابع صفحة الفعاليات لمعرفة المواعيد والأماكن.", en: "Winter is packed with concerts and shows. Follow the events page for dates and venues." }, date: "2026-12-12", category: { ar: "فعاليات", en: "Events" }, color: "lemon" },
  { slug: "advertising-tips", title: { ar: "٣ نصائح لإعلان ناجح", en: "3 Tips for a Winning Ad" }, excerpt: { ar: "إزاي تخلي إعلانك يوصل للناس الصح.", en: "How to make your ad reach the right people." }, body: { ar: "حدّد جمهورك، اختار رسالة واحدة واضحة، وقِس النتيجة. فريقنا جاهز يساعدك.", en: "Define your audience, pick one clear message, and measure results. Our team is ready to help." }, date: "2026-12-14", category: { ar: "إعلانات", en: "Advertising" }, color: "turq" },
];

export const ads: Ad[] = [
  { id: "a1", title: { ar: "مساحتك هنا", en: "Your ad here" }, text: { ar: "وصّل علامتك لآلاف الزوار كل أسبوع.", en: "Put your brand in front of thousands of weekly visitors." }, href: "advertise", color: "lemon" },
  { id: "a2", title: { ar: "ارعَ فعالية", en: "Sponsor an event" }, text: { ar: "اسمك على فعالية كاملة.", en: "Your name on a full event." }, href: "advertise", color: "turq" },
];
