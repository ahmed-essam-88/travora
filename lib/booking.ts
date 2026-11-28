import type Database from "better-sqlite3";
import crypto from "crypto";
import { audit, notify } from "./db";
import { HttpError } from "./api";

export const POLICY_HOURS = { free_24h: 24, free_72h: 72, non_refundable: 0 } as const;

export function bookingRef() {
  return "TRV-" + crypto.randomBytes(4).toString("hex").toUpperCase();
}

/** Atomic availability check + decrement + booking row. Prevents overbooking. */
export function createBooking(d: Database.Database, p: { userId: number; listingId: number; date: string; guests: number; notes: string; method: "cash_on_arrival" | "bank_transfer"; today?: string }) {
  const today = p.today ?? new Date().toISOString().slice(0, 10);
  if (p.date < today) throw new HttpError(400, "Date is in the past");
  return d.transaction(() => {
    const l = d.prepare(`SELECT l.*, pr.user_id AS provider_user FROM listings l JOIN providers pr ON pr.id=l.provider_id
      WHERE l.id=? AND l.status='published' AND pr.status='approved'`).get(p.listingId) as any;
    if (!l) throw new HttpError(404, "Listing not available");
    const upd = d.prepare("UPDATE availability SET capacity_remaining = capacity_remaining - ? WHERE listing_id=? AND date=? AND capacity_remaining >= ?")
      .run(p.guests, p.listingId, p.date, p.guests);
    if (upd.changes === 0) throw new HttpError(409, "Not enough availability for that date");
    const total = l.price_cents * p.guests;
    const ref = bookingRef();
    const b = d.prepare(`INSERT INTO bookings(ref,listing_id,user_id,date,guests,total_cents,currency,notes,policy_snapshot)
      VALUES (?,?,?,?,?,?,?,?,?)`).run(ref, p.listingId, p.userId, p.date, p.guests, total, l.currency, p.notes, l.cancellation_policy);
    const id = Number(b.lastInsertRowid);
    d.prepare("INSERT INTO payments(booking_id,method,amount_cents,currency,status) VALUES (?,?,?,?, 'pending')").run(id, p.method, total, l.currency);
    audit(d, p.userId, "booking.create", "booking", id, { ref, listing: p.listingId });
    notify(d, l.provider_user, `New booking request ${ref} for ${l.title} on ${p.date} (${p.guests} guests)`);
    notify(d, p.userId, `Booking ${ref} requested. It is NOT confirmed until the provider accepts it.`);
    return { id, ref, total_cents: total, currency: l.currency, status: "pending" };
  })();
}

export function refundEligible(policy: string, bookingDate: string, now = new Date()) {
  const hours = POLICY_HOURS[policy as keyof typeof POLICY_HOURS] ?? 0;
  if (hours === 0) return false;
  const start = new Date(bookingDate + "T00:00:00Z").getTime();
  return start - now.getTime() >= hours * 3600e3;
}

export function cancelBooking(d: Database.Database, bookingId: number, actorId: number, actorRole: string, now = new Date()) {
  return d.transaction(() => {
    const b = d.prepare(`SELECT b.*, pr.user_id AS provider_user, l.title FROM bookings b JOIN listings l ON l.id=b.listing_id
      JOIN providers pr ON pr.id=l.provider_id WHERE b.id=?`).get(bookingId) as any;
    if (!b) throw new HttpError(404, "Not found");
    if (actorRole !== "admin" && b.user_id !== actorId && b.provider_user !== actorId) throw new HttpError(403, "Not allowed");
    if (b.status === "cancelled" || b.status === "rejected") throw new HttpError(409, "Already closed");
    d.prepare("UPDATE bookings SET status='cancelled' WHERE id=?").run(bookingId);
    d.prepare("UPDATE availability SET capacity_remaining = capacity_remaining + ? WHERE listing_id=? AND date=?").run(b.guests, b.listing_id, b.date);
    const pay = d.prepare("SELECT * FROM payments WHERE booking_id=?").get(bookingId) as any;
    // Provider cancellations are always refundable; traveler cancellations follow the policy snapshot.
    const refundable = b.provider_user === actorId || refundEligible(b.policy_snapshot, b.date, now);
    let refund = "none";
    if (pay) {
      if (pay.status === "verified") {
        refund = refundable ? "refund_requested" : "not_refundable";
        if (refundable) d.prepare("UPDATE payments SET status='refund_requested', updated_at=datetime('now') WHERE id=?").run(pay.id);
      } else {
        d.prepare("UPDATE payments SET status='failed', updated_at=datetime('now') WHERE id=?").run(pay.id);
      }
    }
    audit(d, actorId, "booking.cancel", "booking", bookingId, { refund });
    notify(d, b.user_id, `Booking ${b.ref} cancelled. Refund: ${refund}.`);
    notify(d, b.provider_user, `Booking ${b.ref} cancelled.`);
    return { status: "cancelled", refund };
  })();
}
