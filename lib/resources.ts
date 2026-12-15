// تعريف أقسام لوحة التحكم — كل قسم = جدول + حقوله. أضف حقل هنا يظهر في النموذج تلقائياً.
export type Opt = { value: string; label: string };
export type Field = {
  name: string; label: string;
  type: "text" | "textarea" | "select" | "datetime" | "checkbox" | "url" | "number";
  options?: Opt[]; optionsFrom?: "categories"; required?: boolean; rtl?: boolean; help?: string; group: string; wide?: boolean;
};
export type Resource = {
  key: string; table: string; label: string; singular: string; icon: string;
  titleField: string; slugFrom?: string; orderBy: string; statusField?: string; fields: Field[];
  list: { name: string; label: string; kind?: "status" | "date" | "color" | "bool" | "number" }[];
  publicPath?: string;
};

const colors: Opt[] = [{ value: "pink", label: "وردي" }, { value: "lemon", label: "أصفر" }, { value: "turq", label: "تركواز" }];
const pubStatus: Opt[] = [{ value: "draft", label: "مسودة" }, { value: "published", label: "منشور" }, { value: "archived", label: "مؤرشف" }];

export const resources: Record<string, Resource> = {
  events: {
    key: "events", table: "events", label: "الفعاليات", singular: "فعالية", icon: "🎤", titleField: "title_ar", slugFrom: "title_en",
    orderBy: "starts_at DESC", statusField: "status", publicPath: "events",
    list: [{ name: "title_ar", label: "العنوان" }, { name: "starts_at", label: "الموعد", kind: "date" }, { name: "featured", label: "مميزة", kind: "bool" }, { name: "status", label: "الحالة", kind: "status" }],
    fields: [
      { name: "title_ar", label: "العنوان (عربي)", type: "text", required: true, rtl: true, group: "المحتوى" },
      { name: "title_en", label: "العنوان (English)", type: "text", required: true, group: "المحتوى" },
      { name: "desc_ar", label: "الوصف (عربي)", type: "textarea", rtl: true, group: "المحتوى", wide: true },
      { name: "desc_en", label: "الوصف (English)", type: "textarea", group: "المحتوى", wide: true },
      { name: "starts_at", label: "الموعد", type: "datetime", required: true, group: "الموعد والمكان" },
      { name: "venue_ar", label: "المكان (عربي)", type: "text", rtl: true, group: "الموعد والمكان" },
      { name: "venue_en", label: "المكان (English)", type: "text", group: "الموعد والمكان" },
      { name: "category_id", label: "التصنيف", type: "select", optionsFrom: "categories", group: "التنظيم" },
      { name: "color", label: "لون الكارت", type: "select", options: colors, group: "التنظيم" },
      { name: "image_url", label: "رابط الصورة", type: "url", group: "التنظيم", help: "رابط مباشر لصورة (اختياري)" },
      { name: "ticket_url", label: "رابط الحجز/التذاكر", type: "url", group: "التنظيم" },
      { name: "featured", label: "فعالية مميزة", type: "checkbox", group: "النشر" },
      { name: "status", label: "الحالة", type: "select", options: pubStatus, group: "النشر" },
    ],
  },
  news: {
    key: "news", table: "news", label: "الأخبار", singular: "خبر", icon: "📰", titleField: "title_ar", slugFrom: "title_en",
    orderBy: "published_at DESC", statusField: "status", publicPath: "news",
    list: [{ name: "title_ar", label: "العنوان" }, { name: "published_at", label: "تاريخ النشر", kind: "date" }, { name: "views", label: "مشاهدات", kind: "number" }, { name: "status", label: "الحالة", kind: "status" }],
    fields: [
      { name: "title_ar", label: "العنوان (عربي)", type: "text", required: true, rtl: true, group: "المحتوى" },
      { name: "title_en", label: "العنوان (English)", type: "text", required: true, group: "المحتوى" },
      { name: "excerpt_ar", label: "ملخص (عربي)", type: "textarea", rtl: true, group: "المحتوى", wide: true },
      { name: "excerpt_en", label: "ملخص (English)", type: "textarea", group: "المحتوى", wide: true },
      { name: "body_ar", label: "نص الخبر (عربي)", type: "textarea", rtl: true, group: "المحتوى", wide: true },
      { name: "body_en", label: "نص الخبر (English)", type: "textarea", group: "المحتوى", wide: true },
      { name: "category_id", label: "التصنيف", type: "select", optionsFrom: "categories", group: "التنظيم" },
      { name: "color", label: "اللون", type: "select", options: colors, group: "التنظيم" },
      { name: "image_url", label: "رابط الصورة", type: "url", group: "التنظيم" },
      { name: "published_at", label: "تاريخ النشر", type: "datetime", group: "النشر" },
      { name: "featured", label: "خبر مميز", type: "checkbox", group: "النشر" },
      { name: "status", label: "الحالة", type: "select", options: pubStatus, group: "النشر" },
    ],
  },
  ads: {
    key: "ads", table: "ads", label: "الإعلانات", singular: "إعلان", icon: "📣", titleField: "title_ar", orderBy: "sort_order ASC, id DESC", statusField: "status",
    list: [{ name: "title_ar", label: "الإعلان" }, { name: "advertiser", label: "المعلن" }, { name: "placement", label: "المكان" }, { name: "clicks", label: "نقرات", kind: "number" }, { name: "ends_at", label: "ينتهي", kind: "date" }, { name: "status", label: "الحالة", kind: "status" }],
    fields: [
      { name: "advertiser", label: "اسم المعلن", type: "text", group: "المعلن" },
      { name: "title_ar", label: "العنوان (عربي)", type: "text", required: true, rtl: true, group: "المحتوى" },
      { name: "title_en", label: "العنوان (English)", type: "text", required: true, group: "المحتوى" },
      { name: "text_ar", label: "النص (عربي)", type: "text", rtl: true, group: "المحتوى" },
      { name: "text_en", label: "النص (English)", type: "text", group: "المحتوى" },
      { name: "link_url", label: "رابط الإعلان", type: "url", group: "المحتوى", help: "رابط خارجي أو مسار داخلي زي /advertise" },
      { name: "image_url", label: "رابط الصورة", type: "url", group: "المحتوى" },
      { name: "color", label: "اللون", type: "select", options: colors, group: "المحتوى" },
      { name: "placement", label: "مكان الظهور", type: "select", options: [{ value: "home", label: "الرئيسية" }, { value: "events", label: "صفحة الفعاليات" }, { value: "news", label: "صفحة الأخبار" }], group: "الجدولة" },
      { name: "sort_order", label: "الترتيب", type: "number", group: "الجدولة", help: "الأصغر يظهر الأول" },
      { name: "starts_at", label: "يبدأ", type: "datetime", group: "الجدولة", help: "فاضي = من دلوقتي" },
      { name: "ends_at", label: "ينتهي", type: "datetime", group: "الجدولة", help: "فاضي = بدون نهاية" },
      { name: "status", label: "الحالة", type: "select", options: [{ value: "active", label: "شغال" }, { value: "paused", label: "موقوف" }], group: "الجدولة" },
    ],
  },
  categories: {
    key: "categories", table: "categories", label: "التصنيفات", singular: "تصنيف", icon: "🏷️", titleField: "name_ar", orderBy: "sort_order ASC, id ASC",
    list: [{ name: "name_ar", label: "الاسم" }, { name: "name_en", label: "English" }, { name: "color", label: "اللون", kind: "color" }, { name: "sort_order", label: "الترتيب", kind: "number" }],
    fields: [
      { name: "name_ar", label: "الاسم (عربي)", type: "text", required: true, rtl: true, group: "التصنيف" },
      { name: "name_en", label: "الاسم (English)", type: "text", required: true, group: "التصنيف" },
      { name: "color", label: "اللون", type: "select", options: colors, group: "التصنيف" },
      { name: "sort_order", label: "الترتيب", type: "number", group: "التصنيف" },
    ],
  },
};

export const statusLabels: Record<string, string> = { draft: "مسودة", published: "منشور", archived: "مؤرشف", active: "شغال", paused: "موقوف", new: "جديد", contacted: "تم التواصل", closed: "مغلق" };
export const placementLabels: Record<string, string> = { home: "الرئيسية", events: "الفعاليات", news: "الأخبار" };
