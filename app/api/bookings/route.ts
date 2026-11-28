import { z } from "zod";
import { route } from "@/lib/api";
import { createBooking } from "@/lib/booking";

const schema = z.object({
  listingId: z.coerce.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guests: z.coerce.number().int().min(1).max(50),
  notes: z.string().max(500).default(""),
  method: z.enum(["cash_on_arrival", "bank_transfer"]),
});
export const POST = route({ auth: true, schema }, ({ user, body, db }) => createBooking(db, { userId: user!.id, ...body }));
export const GET = route({ auth: true }, ({ user, db }) =>
  db.prepare(`SELECT b.*, l.title, p.status AS payment_status, p.method FROM bookings b JOIN listings l ON l.id=b.listing_id
    LEFT JOIN payments p ON p.booking_id=b.id WHERE b.user_id=? ORDER BY b.id DESC`).all(user!.id));
