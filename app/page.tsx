import Link from "next/link";
import { getDb } from "@/lib/db";
import { getLang, t } from "@/lib/i18n";
import { pick, monthList } from "@/lib/queries";
import { wikiPhoto } from "@/lib/photo";

export default async function Home() {
  const lang = getLang(); const L = t(lang); const db = getDb();
  const month = new Date().getMonth() + 1;
  const now = (db.prepare("SELECT * FROM destinations").all() as any[]).filter((d) => d.best_months.split(",").map(Number).includes(month)).slice(0, 6);
  const photos = await Promise.all(now.map((d) => wikiPhoto(d.wikipedia_url)));
  return (<div className="space-y-10">
    <section className="rounded-3xl bg-gradient-to-br from-teal-700 to-teal-900 p-8 text-white sm:p-14">
      <h1 className="max-w-3xl text-4xl font-extrabold sm:text-5xl">{L.heroTitle}</h1>
      <p className="mt-4 max-w-2xl text-lg text-white/90">{L.heroSub}</p>
      <div className="mt-6 flex flex-wrap gap-3"><Link href="/destinations" className="rounded-lg bg-sand-500 px-5 py-2.5 font-semibold text-ink">{L.explore}</Link><Link href="/planner" className="rounded-lg border border-white/70 px-5 py-2.5 font-semibold">{L.planner}</Link></div>
    </section>
    <section aria-labelledby="now"><h2 id="now" className="mb-1 text-2xl font-bold">{lang === "ar" ? "وجهات تناسب هذا الشهر" : "Good to visit this month"}</h2>
      <p className="mb-4 text-sm text-slate-600">{lang === "ar" ? "إرشاد تحريري عام، وليس توقعًا للطقس." : "General editorial guidance, not a weather forecast."}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {now.map((d, i) => (<Link key={d.id} href={`/destinations/${d.slug}`} className="card overflow-hidden transition hover:shadow-md">
          <div className="h-40 bg-gradient-to-br from-teal-500 to-teal-900">{photos[i] && <img src={photos[i]!.src} alt={d.name_en} className="h-full w-full object-cover" loading="lazy" />}</div>
          <div className="p-4"><h3 className="text-lg font-bold">{pick(lang, d.name_en, d.name_ar)}</h3><p className="text-sm text-slate-600">{pick(lang, d.country_en, d.country_ar)} · {monthList(d.best_months, lang)}</p></div></Link>))}
      </div></section>
    <section className="grid gap-4 sm:grid-cols-3">
      {[["Plan", lang === "ar" ? "ابنِ جدولًا يوميًا واعرض الأماكن على الخريطة وقدّر المسافات." : "Build day-by-day itineraries, see places on a map, estimate distances."],
        ["Book", lang === "ar" ? "اطلب الحجز من مزوّدين مسجّلين. الحجز طلب حتى يؤكده المزوّد." : "Request bookings from registered providers. A booking is a request until the provider confirms."],
        ["Ask", lang === "ar" ? "مساعد يجاوب على أسئلتك عن الوجهات. النسخة المستضافة بتبعت اللي بتكتبه لخدمة مشتركة مجانية." : "An assistant that answers questions about destinations. The hosted demo sends what you type to a free shared service."]].map(([h, p]) => (<div key={h} className="card p-5"><h3 className="font-bold text-teal-700">{h}</h3><p className="mt-1 text-sm">{p}</p></div>))}
    </section></div>);
}
