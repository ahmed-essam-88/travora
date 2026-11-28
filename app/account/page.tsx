import Link from "next/link";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { fmt } from "@/lib/money";
import { ownerPaymentConfig } from "@/lib/payments";
import { ApiButton, InlineForm } from "@/components/Client";
export const dynamic = "force-dynamic";

export default function Account() {
  const user = currentUser(); if (!user) redirect("/login");
  const db = getDb(); const pay = ownerPaymentConfig();
  const bookings = db.prepare(`SELECT b.*, l.title, p.status pstatus, p.method, p.reference FROM bookings b JOIN listings l ON l.id=b.listing_id LEFT JOIN payments p ON p.booking_id=b.id WHERE b.user_id=? ORDER BY b.id DESC`).all(user.id) as any[];
  const favs = db.prepare(`SELECT f.kind, f.target_id, COALESCE(d.name_en, l.title) name, d.slug FROM favorites f LEFT JOIN destinations d ON f.kind='destination' AND d.id=f.target_id LEFT JOIN listings l ON f.kind='listing' AND l.id=f.target_id WHERE f.user_id=?`).all(user.id) as any[];
  const trips = db.prepare("SELECT * FROM itineraries WHERE user_id=? ORDER BY id DESC").all(user.id) as any[];
  const notes = db.prepare("SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 15").all(user.id) as any[];
  return (<div className="space-y-8"><h1 className="text-3xl font-extrabold">{user.name} <span className="badge">{user.role}</span></h1>
    <section><h2 className="mb-2 text-xl font-bold">Bookings</h2>
      {bookings.length === 0 && <p className="text-sm">No bookings yet.</p>}
      <div className="space-y-3">{bookings.map((b) => (<div key={b.id} className="card p-4"><p className="font-semibold">{b.title} · {b.date} · {b.guests} guest(s) · {fmt(b.total_cents, b.currency)}</p>
        <p className="text-sm">Ref <strong>{b.ref}</strong> · Booking: <span className="badge">{b.status}</span> · Payment ({b.method}): <span className="badge">{b.pstatus}</span></p>
        {b.method === "bank_transfer" && ["pending", "awaiting_verification"].includes(b.pstatus) && b.status !== "cancelled" && (<div className="mt-2 max-w-md rounded bg-sand-100 p-3 text-sm"><p className="font-semibold">Pay by bank transfer to the provider/owner</p><p>{pay.business}: {pay.instructions}</p><p className="mt-1">After paying, enter your transfer reference. It stays "awaiting verification" until an admin checks it.</p>
          <InlineForm url={`/api/payments/${b.id}`} submit="Submit reference" fields={[{ name: "reference", label: "Transfer reference" }]} /></div>)}
        {!["cancelled", "rejected"].includes(b.status) && <div className="mt-2"><ApiButton url={`/api/bookings/${b.id}`} method="PATCH" body={{ action: "cancel" }} danger confirm="Cancel this booking? Refunds follow the listing's cancellation policy.">Cancel booking</ApiButton></div>}</div>))}</div></section>
    <section><h2 className="mb-2 text-xl font-bold">Saved itineraries</h2>{trips.length === 0 && <p className="text-sm">None yet. <Link className="underline" href="/planner">Plan a trip</Link>.</p>}
      <div className="space-y-2">{trips.map((t) => (<div key={t.id} className="card flex flex-wrap items-center justify-between gap-2 p-3"><span>{t.title} ({t.start_date} to {t.end_date})</span><span className="flex flex-wrap items-center gap-2">
        {t.share_token ? <><Link className="text-sm underline" href={`/trip/${t.share_token}`}>Shared link (anyone with it can view)</Link><ApiButton url={`/api/itineraries/${t.id}`} method="PATCH" body={{ share: false }}>Stop sharing</ApiButton></> : <ApiButton url={`/api/itineraries/${t.id}`} method="PATCH" body={{ share: true }}>Create share link</ApiButton>}
        <ApiButton url={`/api/itineraries/${t.id}`} method="DELETE" danger confirm="Delete this itinerary?">Delete</ApiButton></span></div>))}</div></section>
    <section><h2 className="mb-2 text-xl font-bold">Saved</h2><ul className="list-disc ps-5 text-sm">{favs.map((f) => <li key={f.kind + f.target_id}><Link className="underline" href={f.kind === "destination" ? `/destinations/${f.slug}` : `/stays/${f.target_id}`}>{f.name}</Link></li>)}{favs.length === 0 && <li className="list-none">Nothing saved.</li>}</ul></section>
    <section><h2 className="mb-2 flex items-center gap-3 text-xl font-bold">Notifications <ApiButton url="/api/notifications">Mark all read</ApiButton></h2><ul className="space-y-1 text-sm">{notes.map((n) => <li key={n.id} className={n.read ? "text-slate-500" : "font-semibold"}>{n.created_at} · {n.body}</li>)}{notes.length === 0 && <li>No notifications.</li>}</ul>
      <p className="mt-2 text-xs text-slate-500">Notifications are shown in the app. Email delivery is optional and not enabled unless you configure your own SMTP server.</p></section></div>);
}
