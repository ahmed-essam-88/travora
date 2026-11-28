import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { getLang, t } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import { pick } from "@/lib/queries";
import { fmt } from "@/lib/money";
import { ownerPaymentConfig } from "@/lib/payments";
import { BookingForm, FavButton, InlineForm, ApiButton } from "@/components/Client";

const POLICY: Record<string, string> = { free_24h: "Free cancellation up to 24 hours before the date", free_72h: "Free cancellation up to 72 hours before the date", non_refundable: "Non-refundable" };

export default function Stay({ params }: { params: { id: string } }) {
  const lang = getLang(); const L = t(lang); const db = getDb(); const user = currentUser();
  const l = db.prepare(`SELECT l.*, d.name_en, d.name_ar, d.slug, pr.name provider, pr.description pdesc, pr.is_demo pdemo FROM listings l JOIN destinations d ON d.id=l.destination_id JOIN providers pr ON pr.id=l.provider_id WHERE l.id=? AND l.status='published' AND pr.status='approved'`).get(Number(params.id)) as any;
  if (!l) notFound();
  const today = new Date().toISOString().slice(0, 10);
  const av = db.prepare("SELECT date,capacity_remaining c FROM availability WHERE listing_id=? AND date>=? AND c>0 ORDER BY date LIMIT 21").all(l.id, today) as any[];
  const reviews = db.prepare("SELECT r.*, u.name FROM reviews r JOIN users u ON u.id=r.user_id WHERE r.listing_id=? AND r.status='visible' ORDER BY r.id DESC").all(l.id) as any[];
  const saved = user ? !!db.prepare("SELECT 1 FROM favorites WHERE user_id=? AND kind='listing' AND target_id=?").get(user.id, l.id) : false;
  const pay = ownerPaymentConfig();
  return (<div className="grid gap-8 lg:grid-cols-3">
    <div className="space-y-4 lg:col-span-2">
      <p className="text-xs uppercase text-teal-700">{l.kind}{l.is_demo ? <span className="badge ms-2">{L.demo}</span> : null}</p>
      <h1 className="text-3xl font-extrabold">{l.title}</h1>
      <p className="text-slate-600"><Link className="underline" href={`/destinations/${l.slug}`}>{pick(lang, l.name_en, l.name_ar)}</Link> · {l.provider}</p>
      {l.image_path && <img src={`/api/files/${l.image_path}`} alt={l.title} className="max-h-80 w-full rounded-2xl object-cover" />}
      {l.is_demo ? <p className="rounded bg-sand-100 p-3 text-sm font-semibold">Sample data. This listing, its price and its availability are not real.</p> : null}
      <p>{l.description}</p>
      <div className="card p-4"><h2 className="font-bold">Cancellation policy</h2><p className="text-sm">{POLICY[l.cancellation_policy]}. Refunds are handled between you and the provider; the owner verifies payments manually.</p></div>
      <div className="card p-4"><h2 className="font-bold">Provider-entered availability (next dates)</h2>
        {av.length ? <p className="mt-1 flex flex-wrap gap-1.5">{av.map((a) => <span key={a.date} className="badge">{a.date} ({a.c})</span>)}</p> : <p className="text-sm">No open dates.</p>}</div>
      <section><h2 className="mb-2 text-xl font-bold">{L.reviews}</h2>
        {reviews.map((r) => (<div key={r.id} className="card mb-2 p-3"><p className="text-sm font-semibold">{r.name} · {"★".repeat(r.rating)}</p><p className="text-sm">{r.body}</p>{r.provider_response && <p className="mt-1 border-s-2 border-teal-500 ps-2 text-sm text-slate-700">Provider: {r.provider_response}</p>}
          {user && <span className="mt-1 inline-block"><ApiButton url="/api/reports" body={{ targetType: "review", targetId: r.id, reason: "Reported by a user" }}>Report</ApiButton></span>}</div>))}
        {reviews.length === 0 && <p className="text-sm text-slate-600">No reviews yet. Only travelers with a confirmed booking can review a listing.</p>}
        {user && <div className="card mt-3 max-w-lg p-4"><InlineForm url="/api/reviews" extra={{ listingId: l.id }} submit="Post review" fields={[{ name: "rating", label: "Rating (1-5)", type: "number" }, { name: "body", label: "Your review", type: "textarea" }]} /></div>}</section>
    </div>
    <aside className="card h-fit space-y-3 p-5"><p className="text-sm">{L.price}</p><p className="text-3xl font-extrabold">{fmt(l.price_cents, l.currency)}</p>
      {user ? (<><BookingForm listingId={l.id} min={today} currency={l.currency} priceCents={l.price_cents} bankOption={pay.instructions !== "(not configured)"} /><FavButton kind="listing" targetId={l.id} saved={saved} /></>)
        : <p className="text-sm"><Link className="btn" href="/login">{L.signin}</Link> to request a booking.</p>}
      <p className="text-xs text-slate-600">{L.notVerified}</p></aside></div>);
}
