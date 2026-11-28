import { cookies } from "next/headers";
export type Lang = "en" | "ar";
export function getLang(): Lang { return cookies().get("lang")?.value === "ar" ? "ar" : "en"; }
export const dict = {
  en: { brand: "Travora", destinations: "Destinations", stays: "Stays & Tours", planner: "Trip planner", assistant: "AI assistant", signin: "Sign in", register: "Create account", signout: "Sign out",
    account: "My account", provider: "Provider", admin: "Admin", explore: "Explore", search: "Search", all: "All", bestTime: "Best time to visit", attractions: "Attractions",
    culture: "Culture & history", reviews: "Reviews", book: "Request booking", guests: "Guests", date: "Date", total: "Total", demo: "DEMO DATA", price: "Provider-stated price",
    heroTitle: "Plan the trip. Book with real providers.", heroSub: "Discover destinations, build day-by-day itineraries on OpenStreetMap, and request bookings from registered providers.",
    notVerified: "Prices and availability are entered by providers and are not verified by Travora. A booking is only a request until the provider confirms it." },
  ar: { brand: "ترافورا", destinations: "الوجهات", stays: "إقامات وجولات", planner: "مخطط الرحلة", assistant: "المساعد الذكي", signin: "تسجيل الدخول", register: "إنشاء حساب", signout: "تسجيل الخروج",
    account: "حسابي", provider: "مزوّد الخدمة", admin: "الإدارة", explore: "استكشف", search: "بحث", all: "الكل", bestTime: "أفضل وقت للزيارة", attractions: "المعالم",
    culture: "الثقافة والتاريخ", reviews: "التقييمات", book: "طلب حجز", guests: "عدد الضيوف", date: "التاريخ", total: "الإجمالي", demo: "بيانات تجريبية", price: "السعر كما حدده المزوّد",
    heroTitle: "خطّط رحلتك. واحجز مع مزوّدين مسجّلين.", heroSub: "اكتشف الوجهات، وابنِ جدولًا يوميًا على خرائط OpenStreetMap، واطلب الحجز من مزوّدين مسجّلين.",
    notVerified: "الأسعار والتوفر يدخلها المزوّدون ولا تتحقق منها ترافورا. الحجز مجرد طلب حتى يؤكده المزوّد." },
};
export function t(lang: Lang) { return dict[lang]; }
