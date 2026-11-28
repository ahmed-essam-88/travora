import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getLang, t } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { pick, monthList, ratingFor } from "@/lib/queries";
import { wikiPhoto } from "@/lib/photo";
import { fmt } from "@/lib/money";
import Hero from "@/components/Hero";
import Map from "@/components/Map";
import { FavButton, InlineForm } from "@/components/Client";

export default async function Dest({ params }: { params: { slug: string } }) {
  const lang = getLang(); const L = t(lang); const db = getDb(); const user = currentUser();
  const d = db.prepare("SELECT * FROM destinations WHERE slug=?").get(params.slug) as any;
  if (!d) notFound();
  const photo = await wikiPhoto(d.wikipedia_url);
  const att = db.prepare("SELECT * FROM attractions WHERE destination_id=?").all(d.id) as any[];
  const listings = db.prepare(`SELECT l.*, pr.name provider FROM listings l JOIN providers pr ON pr.id=l.provider_id WHERE l.destination_id=? AND l.status='published' AND pr.status='approved' ORDER BY l.kind`).all(d.id) as any[];
  const reviews = db.prepare(`SELECT r.*, u.name FROM reviews r JOIN users u ON u.id=r.user_id WHERE r.destination_id=? AND r.status='visible' ORDER BY r.id DESC LIMIT 20`).all(d.id) as any[];
  const rt = ratingFor("destination_id", d.id);
  const saved = user ? !!db.prepare("SELECT 1 FROM favorites WHERE user_id=? AND kind='destination' AND target_id=?").get(user.id, d.id) : false;
  return (<div className="space-y-8">
    <Hero photo={photo} title={pick(lang, d.name_en, d.name_ar)} sub={pick(lang, d.country_en, d.country_ar)} />
    <div className="flex flex-wrap items-center gap-3">{user && <FavButton kind="destination" targetId={d.id} saved={saved} />}<Link className="btn" href={`/planner?d=${d.slug}`}>{L.planner}</Link>
      <a className="btn-ghost" href={d.wikipedia_url}>Wikipedia</a>{rt.n ? <span className="text-sm">★ {rt.avg} ({rt.n})</span> : null}</div>
    <section className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4"><p className="text-lg">{pick(lang, d.summary_en, d.summary_ar)}</p>
        <div className="card p-4"><h2 className="font-bold">{L.culture}</h2><p className="mt-1 text-sm">{pick(lang, d.culture_en, d.culture_ar)}</p></div>
        <div className="card p-4"><h2 className="font-bold">{L.bestTime}</h2><p className="mt-1 text-sm">{monthList(d.best_months, lang)}. {pick(lang, d.season_en, d.season_ar)}</p><p className="mt-1 text-xs text-slate-500">{lang === "ar" ? "إرشاد تحريري عام وليس توقعًا للطقس." : "Editorial guidance, not a forecast."}</p></div></div>
      <div className="h-80 overflow-hidden rounded-2xl"><Map center={[d.lat, d.lon]} zoom={12} pins={att.map((a) => ({ lat: a.lat, lon: a.lon, label: pick(lang, a.name_en, a.name_ar) }))} /></div>
    </section>
    <section><h2 className="mb-3 text-2xl font-bold">{L.attractions}</h2><div className="grid gap-3 sm:grid-cols-2">
      {att.map((a) => (<div key={a.id} className="card p-4"><h3 className="font-semibold">{pick(lang, a.name_en, a.name_ar)} <span className="badge">{a.kind}</span></h3><p className="text-sm">{a.description_en}</p><p className="text-xs text-slate-500">~{a.visit_hours} h</p></div>))}</div></section>
    <section><h2 className="mb-3 text-2xl font-bold">{L.stays}</h2>
      {listings.length === 0 ? <p className="text-sm text-slate-600">No provider listings here yet.</p> : (<div className="grid gap-3 sm:grid-cols-2">
        {listings.map((l) => (<Link key={l.id} href={`/stays/${l.id}`} className="card p-4 hover:shadow-md"><p className="text-xs uppercase text-teal-700">{l.kind}{l.is_demo ? <span className="badge ms-2">{L.demo}</span> : null}</p>
          <h3 className="font-semibold">{l.title}</h3><p className="text-sm">{L.price}: {fmt(l.price_cents, l.currency)}</p></Link>))}</div>)}</section>
    <section><h2 className="mb-3 text-2xl font-bold">{L.reviews}</h2>
      {reviews.map((r) => (<div key={r.id} className="card mb-2 p-3"><p className="text-sm font-semibold">{r.name} · {"★".repeat(r.rating)}</p><p className="text-sm">{r.body}</p></div>))}
      {reviews.length === 0 && <p className="text-sm text-slate-600">No reviews yet.</p>}
      {user ? <div className="card mt-4 max-w-lg p-4"><InlineForm url="/api/reviews" extra={{ destinationId: d.id }} submit="Post review" fields={[{ name: "rating", label: "Rating (1-5)", type: "number" }, { name: "body", label: "Your review", type: "textarea" }]} /></div> : <p className="mt-3 text-sm"><Link className="underline" href="/login">{L.signin}</Link> to review.</p>}</section>
  </div>);
}
