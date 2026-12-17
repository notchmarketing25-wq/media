export const locales = ["en", "ar"] as const;
export const DEFAULT_LOCALE: "en" | "ar" = "en";
export type Locale = (typeof locales)[number];
export const isLocale = (l: string): l is Locale => (locales as readonly string[]).includes(l);

export const dict = {
  ar: {
    brandLine: "إعلانات · فعاليات · أخبار",
    nav: { home: "الرئيسية", events: "الفعاليات", news: "الأخبار", advertise: "أعلن معنا", about: "من نحن" },
    hero: {
      eyebrow: "CEEN",
      title: "كل اللي بيحصل. في مكان واحد.",
      sub: "إعلانات بتوصل، فعاليات تستاهل، وأخبار أول بأول — من Ceen.",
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
      title: "أعلن مع Ceen",
      sub: "اوصل لجمهورك عبر بانرات الموقع، الأخبار، والفعاليات.",
      plans: [
        { name: "بانر رئيسي", desc: "أعلى الصفحة الرئيسية لمدة أسبوع", color: "pink" },
        { name: "خبر برعاية", desc: "خبر أو مقال مكتوب باسم علامتك", color: "lemon" },
        { name: "رعاية فعالية", desc: "لوجو واسم علامتك على فعالية كاملة", color: "turq" },
      ],
      cta: "اطلب عرض سعر على واتساب",
      form: { title: "أو سيب بياناتك ونكلمك", name: "الاسم", phone: "رقم الموبايل", message: "تفاصيل الإعلان (اختياري)", send: "إرسال", thanks: "وصلنا طلبك. هنتواصل معاك قريب ✓", err: "من فضلك اكتب الاسم ورقم الموبايل" },
      empty: "",
      msg: "أهلاً Ceen، عايز أعرف تفاصيل الإعلانات.",
    },
    about: {
      title: "من نحن",
      body: [
        "Ceen منصة إعلام وإعلانات وفعاليات. بنجمع الخبر والحدث والإعلان في مكان واحد.",
        "شعارنا مبني على حرف N مدمج مع كلاكيت وعدسة كاميرا — تعبير عن الإعلام والأخبار بشكل عصري وبسيط.",
      ],
      services: "Ceen مرتبطة بشركة نوتش سيرفيس، وجزء من المنظومة دي بالكامل.", servicesTitle: "جزء من منظومة نوتش سيرفيس",
      pillars: [["megaphone", "إعلانات", "مساحات إعلانية بتوصّل علامتك للجمهور الصح."], ["ticket", "فعاليات", "حجز تذاكر بسهولة وأمان، ودخول بـ QR أو كارت NFC."], ["news", "أخبار", "خبر بيوصلك أول بأول من مكان واحد."]],
    },
    book: {
      about: "عن الفعالية", gallery: "الصور", tickets: "التذاكر", venue: "المكان", openMaps: "افتح في الخريطة", doors: "فتح الأبواب",
      left: "متبقي", included: "المشمول في السعر", minPerTable: "الحد الأدنى", needMore: "محتاج كراسي أكتر", completeMin: "لازم تكمل {n} كراسي كمان عشان تحجز — الحد الأدنى للطربيزة {min} أفراد", filterCats: "اضغط لتصفية الفئات", ticketsSelected: "التذاكر المختارة", cartEmpty: "السلة فاضية — اختار مكانك من الخريطة.", pickFirst: "اختار مكانك الأول", soldOut: "نفدت", free: "مجاني", qty: "العدد", total: "الإجمالي", fee: "رسوم الخدمة", subtotal: "المجموع",
      payClosed: "الدفع مقفول مؤقتًا لهذه الفعالية — تواصل معنا.", proofLater: "بعد تأكيد الحجز هتلاقي مكان ترفع فيه صورة التحويل.", payOpen: "افتح", payCopy: "نسخ", payCopied: "اتنسخ ✓", payHolder: "اسم صاحب الحساب", payAccount: "الحساب / الرقم", yourDetails: "بياناتك", name: "الاسم", email: "الإيميل", phone: "رقم الموبايل", payWith: "طريقة الدفع", reserve: "احجز الآن", working: "جاري الحجز…",
      pickTickets: "اختار عدد التذاكر", pickSeats: "اختار مقاعدك", hideSeats: "إخفاء الخريطة", seatsSelected: "مقاعدك", noticeTitle: "تنويه مهم", noticeAgree: "قرأت التنويه وموافق", stage: "المسرح", seatFree: "متاح", seatChosen: "اخترته", seatTaken: "محجوز", seatLimit: "الحد الأقصى", perPerson: "للفرد", perTable: "للتربيزة", minSpend: "حد أدنى للتربيزة", tableWord: "تربيزة", loungeWord: "لاونج", chairs: "كراسي", sofa: "كنب", pickTable: "اختار تربيزتك", tableSeats: "كراسي", tableReserved: "محجوزة", tablesSelected: "التربيزات المختارة", minHint: "الحد الأدنى بيتحسب من مشترياتك (أكل ومشروبات) في المكان.", wholeTable: "التربيزة كلها بتتحجز لمجموعتك", areaLeft: "شمال", areaCenter: "وسط", areaRight: "يمين", people: "أفراد", perPersonPrice: "سعر الفرد", chairsCount: "عدد الكراسي", tableTotal: "إجمالي التربيزة", tablePrice: "سعر التربيزة كاملة", minSpendLabel: "الحد الأدنى للصرف", selectTable: "احجز التربيزة", unselectTable: "إلغاء الاختيار", selectAllChairs: "اختار كل الكراسي", close: "إغلاق", entrance: "المدخل", tapChairs: "اضغط على الكراسي اللي عايزها", modeLounge: "لاونج", modeTables: "تربيزات", modeRows: "كراسي", yourPick: "اختياراتك", liveWord: "مباشر", livePick: "اختار تربيزة أو كراسي من الخريطة وهتظهر هنا لحظيًا", available: "متاح", minGuests: "الحد الأدنى للأفراد", priceWord: "السعر", allZones: "كل الفئات", hintWhole: "اضغط على التربيزة أو أي كرسي لحجز التربيزة كلها", hintBoth: "اختار التربيزة كلها أو كراسي منفصلة", hintRows: "اختار كراسيك", pickAll: "الكل", clear: "مسح", zoneFull: "اكتمل العدد", notOpen: "الحجز غير متاح حالياً", comingSoon: "الحجز يفتح قريباً", external: "احجز تذكرتك",
      errors: { MIN_GUESTS: "التربيزة دي ليها حد أدنى للأفراد — زوّد عدد الكراسي", INVALID: "راجع بياناتك (الاسم والإيميل ورقم الموبايل)", EMPTY: "اختار تذكرة واحدة على الأقل", TOO_MANY: "طلبات كتير معلّقة. جرّب بعد شوية.", CLOSED: "الحجز مقفول لهذه الفعالية", METHOD: "اختار طريقة دفع", LIMIT: "تجاوزت الحد الأقصى للفئة دي في الطلب", SOLD_OUT: "الكمية المطلوبة مش متاحة", PAYMENT: "تعذّر بدء الدفع الأونلاين. جرّب طريقة تانية أو كلمنا.", BALANCE: "رصيد المحفظة مش كفاية", LOGIN: "سجّل دخول الأول", SEATS: "اختار المقاعد الأول", TABLE_FULL: "التربيزة دي بتتحجز كلها مع بعض.", SEAT_TAKEN: "مقعد أو أكتر اتحجز قبل ما تكمل. اختار تاني." },
    },
    order: {
      title: "حجزك", code: "كود الحجز", status: { pending: "في انتظار الدفع", paid: "تم الدفع", cancelled: "ملغي", expired: "انتهت مهلة الحجز", refunded: "تم الاسترداد" },
      proofTitle: "ارفع صورة التحويل (إيصال الدفع)", proofHint: "بعد ما تحوّل، ارفع صورة/سكرين شوت التحويل وفريقنا هيراجعها ويأكد حجزك.", proofDone: "اتسلّمت صورة التحويل — في انتظار مراجعة الفريق", proofPick: "اختار صورة التحويل", proofReplace: "استبدال الصورة", proofFail: "فشل الرفع، جرّب تاني", working: "جاري الرفع…", payOpen: "افتح", payCopy: "نسخ", payCopied: "اتنسخ ✓", payHolder: "اسم صاحب الحساب", payAccount: "الحساب / الرقم", howToPay: "طريقة الدفع", holdUntil: "الحجز ساري حتى", afterPay: "بعد الدفع ابعتلنا إثبات التحويل على واتساب مع كود الحجز، وهنأكد التذاكر.", sendProof: "ابعت إثبات الدفع", yourTickets: "تذاكرك",
      showAtDoor: "اعرض الـ QR على الباب", bookmark: "احتفظ بالرابط ده، منه هتلاقي تذاكرك.", payOnline: "أكمل الدفع أونلاين", checking: "بنتأكد من الدفع…", refresh: "تحديث الحالة", notFound: "الحجز غير موجود",
    },
    footer: { rights: "جميع الحقوق محفوظة", contact: "تواصل معنا" },
    empty: { events: "مفيش فعاليات حالياً", news: "مفيش أخبار حالياً" },
    lang: "English",
  },
  en: {
    brandLine: "Ads · Events · News",
    nav: { home: "Home", events: "Events", news: "News", advertise: "Advertise", about: "About" },
    hero: {
      eyebrow: "CEEN",
      title: "Everything happening. One place.",
      sub: "Ads that land, events worth going to, and news as it breaks — by Ceen.",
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
      title: "Advertise with Ceen",
      sub: "Reach your audience through site banners, news and events.",
      plans: [
        { name: "Hero banner", desc: "Top of the home page for one week", color: "pink" },
        { name: "Sponsored story", desc: "An article written under your brand", color: "lemon" },
        { name: "Event sponsorship", desc: "Your logo and name on a full event", color: "turq" },
      ],
      cta: "Request a quote on WhatsApp",
      form: { title: "Or leave your details and we'll call you", name: "Name", phone: "Phone", message: "Ad details (optional)", send: "Send", thanks: "Got it. We'll contact you soon ✓", err: "Please enter your name and phone" },
      empty: "",
      msg: "Hi Ceen, I'd like details about advertising.",
    },
    about: {
      title: "About",
      body: [
        "Ceen is a media, advertising and events platform — news, events and ads in one place.",
        "Our mark merges the letter N with a clapperboard and a camera lens — a modern, minimal nod to media and news.",
      ],
      services: "Ceen is linked to NOTCH Services and is a full part of its ecosystem.", servicesTitle: "Part of the NOTCH Services ecosystem",
      pillars: [["megaphone", "Advertising", "Ad placements that put your brand in front of the right audience."], ["ticket", "Events", "Easy, secure ticket booking and entry with a QR code or NFC card."], ["news", "News", "News as it happens, all in one place."]],
    },
    book: {
      about: "About the event", gallery: "Gallery", tickets: "Tickets", venue: "Venue", openMaps: "Open in Maps", doors: "Doors open",
      left: "left", included: "Included in the price", minPerTable: "minimum", needMore: "needs more chairs", completeMin: "Select {n} more chair(s) to book — minimum {min} guests per table", filterCats: "Click to filter categories", ticketsSelected: "Tickets selected", cartEmpty: "Your cart is empty — pick a spot on the map.", pickFirst: "Pick your spot first", soldOut: "Sold out", free: "Free", qty: "Qty", total: "Total", fee: "Service fee", subtotal: "Subtotal",
      payClosed: "Payments are currently closed for this event — please contact us.", proofLater: "After you confirm, you can upload your transfer screenshot.", payOpen: "Open", payCopy: "Copy", payCopied: "Copied ✓", payHolder: "Account holder", payAccount: "Account / number", yourDetails: "Your details", name: "Full name", email: "Email", phone: "Mobile number", payWith: "Payment method", reserve: "Book now", working: "Booking…",
      pickTickets: "Choose your tickets", pickSeats: "Choose your seats", hideSeats: "Hide map", seatsSelected: "Your seats", noticeTitle: "Important notice", noticeAgree: "I have read the notice and agree", stage: "STAGE", seatFree: "Available", seatChosen: "Selected", seatTaken: "Taken", seatLimit: "Max", perPerson: "per person", perTable: "per table", minSpend: "minimum spend per table", tableWord: "Table", loungeWord: "Lounge", chairs: "chairs", sofa: "sofa", pickTable: "Pick your table", tableSeats: "seats", tableReserved: "Reserved", tablesSelected: "Selected tables", minHint: "The minimum is spent on food & drinks at the venue.", wholeTable: "The whole table is reserved for your group", areaLeft: "Left", areaCenter: "Center", areaRight: "Right", people: "guests", perPersonPrice: "Price per person", chairsCount: "Chairs at the table", tableTotal: "Table total", tablePrice: "Whole table price", minSpendLabel: "Minimum spend", selectTable: "Book this table", unselectTable: "Remove", selectAllChairs: "Select all chairs", close: "Close", entrance: "Entrance", tapChairs: "Tap the chairs you want", modeLounge: "Lounge", modeTables: "Tables", modeRows: "Seats", yourPick: "Your selection", liveWord: "LIVE", livePick: "Pick a table or seats on the map and they show up here instantly", available: "available", minGuests: "Minimum guests", priceWord: "Price", allZones: "All categories", hintWhole: "Tap the table or any chair to book the whole table", hintBoth: "Pick the whole table or single chairs", hintRows: "Pick your seats", pickAll: "All", clear: "Clear", zoneFull: "Limit reached", notOpen: "Booking is not available right now", comingSoon: "Booking opens soon", external: "Get tickets",
      errors: { MIN_GUESTS: "This table has a minimum number of guests — select more chairs", INVALID: "Please check your name, email and mobile number", EMPTY: "Select at least one ticket", TOO_MANY: "Too many pending orders. Try again later.", CLOSED: "Booking is closed for this event", METHOD: "Choose a payment method", LIMIT: "You exceeded the per-order limit for a ticket type", SOLD_OUT: "That quantity is no longer available", PAYMENT: "Couldn't start the online payment. Try another method or contact us.", BALANCE: "Not enough wallet balance", LOGIN: "Please log in first", SEATS: "Please choose your seats", TABLE_FULL: "This table can only be booked as a whole.", SEAT_TAKEN: "One or more seats were just taken. Please pick again." },
    },
    order: {
      title: "Your booking", code: "Booking code", status: { pending: "Awaiting payment", paid: "Paid ✓", cancelled: "Cancelled", expired: "Reservation expired", refunded: "Refunded" },
      proofTitle: "Upload your transfer screenshot", proofHint: "After you transfer, upload a screenshot of the payment. Our team reviews it and confirms your booking.", proofDone: "Screenshot received — waiting for our team to review", proofPick: "Choose screenshot", proofReplace: "Replace image", proofFail: "Upload failed, please try again", working: "Uploading…", payOpen: "Open", payCopy: "Copy", payCopied: "Copied ✓", payHolder: "Account holder", payAccount: "Account / number", howToPay: "How to pay", holdUntil: "Your reservation is held until", afterPay: "After paying, send us the proof on WhatsApp with your booking code and we'll confirm your tickets.", sendProof: "Send payment proof", yourTickets: "Your tickets",
      showAtDoor: "Show this QR at the door", bookmark: "Keep this link — your tickets live here.", payOnline: "Complete payment online", checking: "Checking your payment…", refresh: "Refresh status", notFound: "Booking not found",
    },
    footer: { rights: "All rights reserved", contact: "Contact us" },
    empty: { events: "No events right now", news: "No news yet" },
    lang: "عربي",
  },
};
export const t = (l: Locale) => dict[l];
