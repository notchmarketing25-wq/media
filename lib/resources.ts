import { PAY_METHODS } from "./pay";
import { FACILITIES } from "./facilities";
// تعريف أقسام لوحة التحكم — كل قسم = جدول + حقوله. أضف حقل هنا يظهر في النموذج تلقائياً.
export type Opt = { value: string; label: string };
export type Field = {
  name: string; label: string;
  type: "text" | "textarea" | "select" | "datetime" | "checkbox" | "url" | "number" | "image" | "gallery" | "multicheck";
  options?: Opt[]; optionsFrom?: "categories" | "sponsor_packages" | "organizers"; required?: boolean; rtl?: boolean; help?: string; group: string; wide?: boolean;
};
export type Resource = {
  key: string; table: string; label: string; singular: string; icon: string;
  titleField: string; slugFrom?: string; orderBy: string; statusField?: string; fields: Field[];
  list: { name: string; label: string; kind?: "status" | "date" | "color" | "bool" | "number" }[];
  publicPath?: string;
};

const colors: Opt[] = [{ value: "pink", label: "وردي" }, { value: "lemon", label: "أصفر" }, { value: "turq", label: "تركواز" }];
const pubStatus: Opt[] = [{ value: "draft", label: "مسودة" }, { value: "published", label: "منشور" }, { value: "archived", label: "مؤرشف" }];

const bookModes: Opt[] = [
  { value: "none", label: "بدون حجز (عرض فقط)" },
  { value: "external", label: "حجز عبر رابط خارجي" },
  { value: "manual", label: "حجز من الموقع (تذاكر + دفع)" },
];

export const resources: Record<string, Resource> = {
  events: {
    key: "events", table: "events", label: "الفعاليات", singular: "فعالية", icon: "🎤", titleField: "title_en", slugFrom: "title_en",
    orderBy: "starts_at DESC", statusField: "status", publicPath: "events",
    list: [{ name: "title_en", label: "العنوان" }, { name: "starts_at", label: "الموعد", kind: "date" }, { name: "booking_mode", label: "الحجز" }, { name: "featured", label: "مميزة", kind: "bool" }, { name: "status", label: "الحالة", kind: "status" }],
    fields: [
      { name: "title_en", label: "Title (English) — الأساسي", type: "text", required: true, group: "المحتوى" },
      { name: "title_ar", label: "العنوان (عربي) — اختياري", type: "text", rtl: true, group: "المحتوى" },
      { name: "desc_en", label: "Description (English)", type: "textarea", group: "المحتوى", wide: true },
      { name: "desc_ar", label: "الوصف (عربي)", type: "textarea", rtl: true, group: "المحتوى", wide: true },
      { name: "image_url", label: "صورة الغلاف", type: "image", group: "الصور" },
      { name: "gallery", label: "معرض الصور", type: "gallery", group: "الصور", wide: true },
      { name: "partner_logos", label: "لوجوهات المكان / «بالتعاون مع»", type: "gallery", group: "الصور", wide: true, help: "بتظهر في شريط فوق صفحة الفعالية. ارفع لوجو الـ Venue أو الشركاء (يفضل خلفية شفافة)" },
      { name: "starts_at", label: "موعد البداية", type: "datetime", required: true, group: "الموعد والمكان" },
      { name: "doors_at", label: "فتح الأبواب", type: "datetime", group: "الموعد والمكان" },
      { name: "venue_en", label: "Venue (English)", type: "text", group: "الموعد والمكان" },
      { name: "venue_ar", label: "المكان (عربي)", type: "text", rtl: true, group: "الموعد والمكان" },
      { name: "organizer_id", label: "الجهة المنظّمة (Organizer)", type: "select", optionsFrom: "organizers", group: "الموعد والمكان", help: "اختار من القايمة — أضف الشركات ولوجوهم من «الجهات المنظّمة»" },
      { name: "map_url", label: "رابط الخريطة (Google Maps)", type: "url", group: "الموعد والمكان" },
      { name: "booking_mode", label: "نظام الحجز", type: "select", options: bookModes, group: "الحجز والدفع" },
      { name: "ticket_url", label: "رابط الحجز الخارجي", type: "url", group: "الحجز والدفع", help: "لو اخترت «حجز عبر رابط خارجي»" },
      { name: "payment_methods", label: "طرق الدفع المتاحة", type: "multicheck", options: PAY_METHODS.filter((m) => m.key !== "balance").map((m) => ({ value: m.key, label: m.ar })), group: "الحجز والدفع", wide: true },
      { name: "allow_balance", label: "السماح بالدفع من رصيد المحفظة", type: "checkbox", group: "الحجز والدفع", help: "قفل أي طريقة دفع: شيل علامة الصح من «طرق الدفع المتاحة» فوق، ورصيد المحفظة من هنا." },
      { name: "payment_info_en", label: "Payment instructions (English)", type: "textarea", group: "الحجز والدفع", wide: true, help: "مثال: InstaPay: name@instapay — ابعت صورة التحويل واتساب" },
      { name: "booking_notice_en", label: "Booking notice (English)", type: "textarea", group: "الحجز والدفع", wide: true, help: "تنويه بيظهر للعميل قبل تأكيد الحجز وفي صفحة الحجز (مثال: التذكرة غير قابلة للاسترداد، لازم إثبات هوية…)" },
      { name: "booking_notice_ar", label: "تنويه الحجز (عربي)", type: "textarea", rtl: true, group: "الحجز والدفع", wide: true },
      { name: "payment_info_ar", label: "تعليمات الدفع (عربي)", type: "textarea", rtl: true, group: "الحجز والدفع", wide: true },
      { name: "fee_per_ticket", label: "رسوم خدمة لكل تذكرة (ج.م)", type: "number", group: "الحجز والدفع" },
      { name: "sales_start", label: "بداية البيع", type: "datetime", group: "الحجز والدفع", help: "فاضي = من دلوقتي" },
      { name: "sales_end", label: "نهاية البيع", type: "datetime", group: "الحجز والدفع", help: "فاضي = لحد الفعالية" },
      { name: "entry_rules_en", label: "Entry requirements (English)", type: "textarea", group: "تفاصيل إضافية", wide: true, help: "السن، المواعيد، الممنوعات… سطر لكل شرط" },
      { name: "entry_rules_ar", label: "شروط الدخول (عربي)", type: "textarea", rtl: true, group: "تفاصيل إضافية", wide: true },
      { name: "facilities", label: "المرافق", type: "multicheck", options: FACILITIES.map((f) => ({ value: f.key, label: `${f.icon} ${f.ar}` })), group: "تفاصيل إضافية", wide: true },
      { name: "allow_self_cancel", label: "السماح للعميل بإلغاء الحجز (الفلوس للمحفظة)", type: "checkbox", group: "سياسة الإلغاء والتحويل" },
      { name: "cancel_hours", label: "آخر موعد للإلغاء (ساعات قبل الفعالية)", type: "number", group: "سياسة الإلغاء والتحويل", help: "الافتراضي 24. رسوم الخدمة مش بترجع في الإلغاء الشخصي" },
      { name: "allow_transfer", label: "السماح بتحويل التذاكر لعميل تاني", type: "checkbox", group: "سياسة الإلغاء والتحويل" },
      { name: "transfer_hours", label: "آخر موعد للتحويل (ساعات قبل الفعالية)", type: "number", group: "سياسة الإلغاء والتحويل", help: "الافتراضي 1" },
      { name: "category_id", label: "التصنيف", type: "select", optionsFrom: "categories", group: "التنظيم" },
      { name: "color", label: "لون الكارت", type: "select", options: colors, group: "التنظيم" },
      { name: "featured", label: "فعالية مميزة", type: "checkbox", group: "النشر" },
      { name: "status", label: "الحالة", type: "select", options: pubStatus, group: "النشر" },
    ],
  },
  news: {
    key: "news", table: "news", label: "الأخبار", singular: "خبر", icon: "📰", titleField: "title_en", slugFrom: "title_en",
    orderBy: "published_at DESC", statusField: "status", publicPath: "news",
    list: [{ name: "title_en", label: "العنوان" }, { name: "published_at", label: "تاريخ النشر", kind: "date" }, { name: "views", label: "مشاهدات", kind: "number" }, { name: "status", label: "الحالة", kind: "status" }],
    fields: [
      { name: "title_en", label: "Title (English) — الأساسي", type: "text", required: true, group: "المحتوى" },
      { name: "title_ar", label: "العنوان (عربي) — اختياري", type: "text", rtl: true, group: "المحتوى" },
      { name: "excerpt_en", label: "Excerpt (English)", type: "textarea", group: "المحتوى", wide: true },
      { name: "excerpt_ar", label: "ملخص (عربي)", type: "textarea", rtl: true, group: "المحتوى", wide: true },
      { name: "body_en", label: "Body (English)", type: "textarea", group: "المحتوى", wide: true },
      { name: "body_ar", label: "نص الخبر (عربي)", type: "textarea", rtl: true, group: "المحتوى", wide: true },
      { name: "image_url", label: "صورة الخبر", type: "image", group: "الصور" },
      { name: "category_id", label: "التصنيف", type: "select", optionsFrom: "categories", group: "التنظيم" },
      { name: "color", label: "اللون", type: "select", options: colors, group: "التنظيم" },
      { name: "published_at", label: "تاريخ النشر", type: "datetime", group: "النشر" },
      { name: "featured", label: "خبر مميز", type: "checkbox", group: "النشر" },
      { name: "status", label: "الحالة", type: "select", options: pubStatus, group: "النشر" },
    ],
  },
  ads: {
    key: "ads", table: "ads", label: "الإعلانات", singular: "إعلان", icon: "📣", titleField: "title_en", orderBy: "sort_order ASC, id DESC", statusField: "status",
    list: [{ name: "title_en", label: "الإعلان" }, { name: "advertiser", label: "المعلن" }, { name: "placement", label: "المكان" }, { name: "clicks", label: "نقرات", kind: "number" }, { name: "ends_at", label: "ينتهي", kind: "date" }, { name: "status", label: "الحالة", kind: "status" }],
    fields: [
      { name: "advertiser", label: "اسم المعلن", type: "text", group: "المعلن" },
      { name: "title_en", label: "Title (English) — الأساسي", type: "text", required: true, group: "المحتوى" },
      { name: "title_ar", label: "العنوان (عربي) — اختياري", type: "text", rtl: true, group: "المحتوى" },
      { name: "text_en", label: "Text (English)", type: "text", group: "المحتوى" },
      { name: "text_ar", label: "النص (عربي)", type: "text", rtl: true, group: "المحتوى" },
      { name: "link_url", label: "رابط الإعلان", type: "url", group: "المحتوى", help: "رابط خارجي أو مسار داخلي زي /advertise" },
      { name: "image_url", label: "صورة الإعلان", type: "image", group: "المحتوى" },
      { name: "color", label: "اللون", type: "select", options: colors, group: "المحتوى" },
      { name: "placement", label: "مكان الظهور", type: "select", options: [{ value: "home", label: "الرئيسية" }, { value: "events", label: "صفحة الفعاليات" }, { value: "news", label: "صفحة الأخبار" }, { value: "banner_top", label: "بانر عريض — أعلى كل الصفحات" }, { value: "banner_inline", label: "بانر عريض — وسط الصفحة الرئيسية وصفحة الفعالية" }, { value: "banner_bottom", label: "بانر عريض — أسفل كل الصفحات" }], group: "الجدولة", help: "البانرات العريضة بتظهر في أماكن ثابتة وبتتحكم في تشغيلها من الإعدادات" },
      { name: "sort_order", label: "الترتيب", type: "number", group: "الجدولة", help: "الأصغر يظهر الأول" },
      { name: "starts_at", label: "يبدأ", type: "datetime", group: "الجدولة", help: "فاضي = من دلوقتي" },
      { name: "ends_at", label: "ينتهي", type: "datetime", group: "الجدولة", help: "فاضي = بدون نهاية" },
      { name: "status", label: "الحالة", type: "select", options: [{ value: "active", label: "شغال" }, { value: "paused", label: "موقوف" }], group: "الجدولة" },
    ],
  },
  categories: {
    key: "categories", table: "categories", label: "التصنيفات", singular: "تصنيف", icon: "🏷️", titleField: "name_en", orderBy: "sort_order ASC, id ASC",
    list: [{ name: "name_en", label: "الاسم" }, { name: "name_ar", label: "عربي" }, { name: "color", label: "اللون", kind: "color" }, { name: "sort_order", label: "الترتيب", kind: "number" }],
    fields: [
      { name: "name_en", label: "Name (English) — الأساسي", type: "text", required: true, group: "التصنيف" },
      { name: "name_ar", label: "الاسم (عربي)", type: "text", rtl: true, group: "التصنيف" },
      { name: "color", label: "اللون", type: "select", options: colors, group: "التصنيف" },
      { name: "sort_order", label: "الترتيب", type: "number", group: "التصنيف" },
    ],
  },
};

resources.organizers = {
  key: "organizers", table: "organizers", label: "الجهات المنظّمة", singular: "جهة منظّمة", icon: "🏢", titleField: "name_en", orderBy: "name_en ASC",
  list: [{ name: "name_en", label: "الاسم" }, { name: "name_ar", label: "عربي" }, { name: "website", label: "الموقع" }],
  fields: [
    { name: "name_en", label: "Name (English) — الأساسي", type: "text", required: true, group: "الجهة" },
    { name: "name_ar", label: "الاسم (عربي)", type: "text", rtl: true, group: "الجهة" },
    { name: "logo_url", label: "اللوجو", type: "image", group: "الجهة" },
    { name: "website", label: "الموقع / صفحة السوشيال", type: "url", group: "الجهة" },
  ],
};
resources.sponsor_packages = {
  key: "sponsor_packages", table: "sponsor_packages", label: "باقات الرعاية", singular: "باقة", icon: "🏅", titleField: "name_en", orderBy: "sort_order ASC, id ASC",
  list: [{ name: "name_en", label: "الباقة" }, { name: "price_monthly", label: "شهري (ج.م)", kind: "number" }, { name: "price_yearly", label: "سنوي (ج.م)", kind: "number" }, { name: "active", label: "ظاهرة", kind: "bool" }],
  fields: [
    { name: "name_en", label: "Name (English) — الأساسي", type: "text", required: true, group: "الباقة" },
    { name: "name_ar", label: "الاسم (عربي)", type: "text", rtl: true, group: "الباقة" },
    { name: "price_monthly", label: "السعر الشهري (ج.م)", type: "number", group: "الأسعار" },
    { name: "price_yearly", label: "السعر السنوي (ج.م)", type: "number", group: "الأسعار" },
    { name: "benefits_en", label: "Benefits (English)", type: "textarea", group: "المزايا", wide: true, help: "سطر لكل ميزة. اختياري: اكتب «العنوان — الشرح» وهيظهر الشرح في صفحة تفاصيل الباقة" },
    { name: "benefits_ar", label: "المزايا (عربي)", type: "textarea", rtl: true, group: "المزايا", wide: true },
    { name: "sort_order", label: "الترتيب", type: "number", group: "النشر" },
    { name: "popular", label: "الأكثر طلباً (شارة مميزة)", type: "checkbox", group: "النشر" },
    { name: "active", label: "ظاهرة في الموقع", type: "checkbox", group: "النشر" },
  ],
};
resources.sponsors = {
  key: "sponsors", table: "sponsors", label: "الرعاة", singular: "راعي", icon: "🤝", titleField: "company", orderBy: "id DESC", statusField: "status",
  list: [{ name: "company", label: "الشركة" }, { name: "contact_name", label: "المسؤول" }, { name: "billing", label: "الدورة" }, { name: "ends_at", label: "ينتهي", kind: "date" }, { name: "status", label: "الحالة", kind: "status" }],
  fields: [
    { name: "company", label: "الشركة", type: "text", required: true, group: "الراعي" },
    { name: "contact_name", label: "اسم المسؤول", type: "text", group: "الراعي" },
    { name: "phone", label: "الموبايل", type: "text", group: "الراعي" },
    { name: "email", label: "الإيميل", type: "text", group: "الراعي" },
    { name: "package_id", label: "الباقة", type: "select", optionsFrom: "sponsor_packages", group: "الاشتراك" },
    { name: "billing", label: "الدورة", type: "select", options: [{ value: "monthly", label: "شهري" }, { value: "yearly", label: "سنوي" }], group: "الاشتراك" },
    { name: "status", label: "الحالة", type: "select", options: [{ value: "lead", label: "طلب جديد" }, { value: "active", label: "فعّال" }, { value: "ended", label: "منتهي" }], group: "الاشتراك" },
    { name: "starts_at", label: "يبدأ", type: "datetime", group: "الاشتراك" },
    { name: "ends_at", label: "ينتهي", type: "datetime", group: "الاشتراك" },
    { name: "logo_url", label: "اللوجو", type: "image", group: "المواد", help: "بيظهر في الموقع لو الراعي «فعّال»" },
    { name: "notes", label: "ملاحظات داخلية", type: "textarea", group: "المواد", wide: true },
  ],
};

export const statusLabels: Record<string, string> = { lead: "طلب جديد", ended: "منتهي", pending: "معلّق", paid: "مدفوع", cancelled: "ملغي", expired: "منتهي", refunded: "مسترد", draft: "مسودة", published: "منشور", archived: "مؤرشف", active: "شغال", paused: "موقوف", new: "جديد", contacted: "تم التواصل", closed: "مغلق" };
export const placementLabels: Record<string, string> = { home: "الرئيسية", events: "الفعاليات", news: "الأخبار", banner_top: "بانر أعلى", banner_inline: "بانر وسط", banner_bottom: "بانر أسفل" };

export const bookingLabels: Record<string, string> = { none: "عرض فقط", external: "رابط خارجي", manual: "من الموقع", online: "من الموقع" };
export const orderStatusLabels: Record<string, string> = { pending: "معلّق", paid: "مدفوع", cancelled: "ملغي", expired: "منتهي", refunded: "مسترد" };
