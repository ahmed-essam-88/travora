import { redirect } from "next/navigation";
import Link from "next/link";
import { getDb } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { fmt } from "@/lib/money";
import { ApiButton, InlineForm } from "@/components/Client";
export const dynamic = "force-dynamic";

export default function Provider() {
  const user = currentUser(); if (!user || user.role !== "provider") redirect("/login");
  const db = getDb();
  const pr = db.prepare("SELECT * FROM providers WHERE user_id=?").get(user.id) as any;
  const dests = db.prepare("SELECT id,name_en FROM destinations ORDER BY name_en").all() as any[];
  const listings = db.prepare("SELECT * FROM listings WHERE provider_id=? ORDER BY id DESC").all(pr.id) as any[];
  const bookings = db.prepare(`SELECT b.*, l.title, u.name uname, p.status pstatus, p.method FROM bookings b JOIN listings l ON l.id=b.listing_id JOIN users u ON u.id=b.user_id LEFT JOIN payments p ON p.booking_id=b.id WHERE l.provider_id=? ORDER BY b.id DESC`).all(pr.id) as any[];
  const reviews = db.prepare("SELECT r.*, l.title FROM reviews r JOIN listings l ON l.id=r.listing_id WHERE l.provider_id=? ORDER BY r.id DESC").all(pr.id) as any[];
  const stats = db.prepare(`SELECT COUNT(*) n, COALESCE(SUM(CASE WHEN b.status='confirmed' THEN b.total_cents END),0) confirmed, SUM(b.status='pending') pending FROM bookings b JOIN listings l ON l.id=b.listing_id WHERE l.provider_id=?`).get(pr.id) as any;
  return (<div className="space-y-8"><h1 className="text-3xl font-extrabold">{pr.name} <span className="badge">{pr.status}</span></h1>
    {pr.status !== "approved" && <p className="rounded bg-sand-100 p-3 text-sm">Your profile is {pr.status}. An administrator must approve it before you can publish listings.</p>}
    <section className="grid gap-3 sm:grid-cols-3">{[["Booking requests", stats.n], ["Pending", stats.pending ?? 0], ["Confirmed value (provider-stated)", fmt(stats.confirmed, "USD")]].map(([k, v]) => (<div key={String(k)} className="card p-4"><p className="text-sm text-slate-600">{k}</p><p className="text-2xl font-bold">{String(v)}</p></div>))}</section>
    {pr.status === "approved" && <section className="card max-w-xl p-5"><h2 className="mb-3 text-xl font-bold">New listing</h2>
      <InlineForm url="/api/listings" submit="Submit for review" fields={[
        { name: "destinationId", label: "Destination", options: dests.map((d) => [String(d.id), d.name_en]) },
        { name: "kind", label: "Type", options: ["hotel", "tour", "activity", "guide", "transport", "package"].map((k) => [k, k]) },
        { name: "title", label: "Title" }, { name: "description", label: "Description", type: "textarea" },
        { name: "price", label: "Price per guest (your real price)", type: "number" }, { name: "currency", label: "Currency (3 letters)", placeholder: "USD" },
        { name: "dailyCapacity", label: "Default daily capacity", type: "number" },
        { name: "cancellationPolicy", label: "Cancellation policy", options: [["free_24h", "Free up to 24h before"], ["free_72h", "Free up to 72h before"], ["non_refundable", "Non-refundable"]] }]} /></section>}
    <section><h2 className="mb-2 text-xl font-bold">Listings</h2><div className="space-y-3">{listings.map((l) => (<div key={l.id} className="card p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{l.title} <span className="badge">{l.status}</span> · {fmt(l.price_cents, l.currency)}</p>
      <span className="flex gap-2">{l.status === "published" && <Link className="btn-ghost" href={`/stays/${l.id}`}>View</Link>}{l.status !== "closed" && <ApiButton url={`/api/listings/${l.id}`} method="PATCH" body={{ close: true }} danger confirm="Close this listing?">Close</ApiButton>}</span></div>
      <details className="mt-2"><summary className="cursor-pointer text-sm text-teal-700">Availability and price</summary><div className="mt-2 grid gap-4 sm:grid-cols-2">
        <InlineForm url={`/api/listings/${l.id}/availability`} submit="Set availability" fields={[{ name: "from", label: "From", type: "date" }, { name: "to", label: "To", type: "date" }, { name: "capacity", label: "Capacity per day (0 = unavailable)", type: "number" }]} />
        <InlineForm url={`/api/listings/${l.id}`} method="PATCH" submit="Update price" fields={[{ name: "price", label: "New price per guest", type: "number" }]} /></div></details></div>))}
      {listings.length === 0 && <p className="text-sm">No listings yet.</p>}</div></section>
    <section><h2 className="mb-2 text-xl font-bold">Booking requests</h2><div className="space-y-2">{bookings.map((b) => (<div key={b.id} className="card flex flex-wrap items-center justify-between gap-2 p-3 text-sm"><span>{b.ref} · {b.title} · {b.date} · {b.guests} guest(s) · {b.uname} · <span className="badge">{b.status}</span> · payment <span className="badge">{b.pstatus}</span> ({b.method})</span>
      {b.status === "pending" && <span className="flex gap-2"><ApiButton url={`/api/bookings/${b.id}`} method="PATCH" body={{ action: "confirm" }}>Confirm</ApiButton><ApiButton url={`/api/bookings/${b.id}`} method="PATCH" body={{ action: "reject" }} danger>Reject</ApiButton></span>}</div>))}
      {bookings.length === 0 && <p className="text-sm">No requests yet.</p>}</div></section>
    <section><h2 className="mb-2 text-xl font-bold">Reviews</h2>{reviews.map((r) => (<div key={r.id} className="card mb-2 p-3 text-sm"><p>{r.title} · {"★".repeat(r.rating)} · {r.body}</p>{r.provider_response ? <p className="mt-1 text-slate-600">Your response: {r.provider_response}</p> : <div className="mt-2 max-w-md"><InlineForm url={`/api/reviews/${r.id}`} method="PATCH" submit="Respond" fields={[{ name: "response", label: "Public response" }]} /></div>}</div>))}{reviews.length === 0 && <p className="text-sm">No reviews yet.</p>}</section></div>);
}
