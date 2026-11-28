import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { audit } from "@/lib/db";
const schema = z.object({ destinationId: z.coerce.number().int().optional(), listingId: z.coerce.number().int().optional(), rating: z.coerce.number().int().min(1).max(5), body: z.string().min(5).max(1500) });
export const POST = route({ auth: true, schema }, ({ user, body, db }) => {
  if (!body.destinationId && !body.listingId) throw new HttpError(400, "Pick a destination or listing");
  if (body.listingId) {
    // Only travelers with a confirmed booking can review a listing.
    const ok = db.prepare("SELECT 1 FROM bookings WHERE user_id=? AND listing_id=? AND status='confirmed'").get(user!.id, body.listingId);
    if (!ok) throw new HttpError(403, "You can review a listing after a confirmed booking");
  }
  const r = db.prepare("INSERT INTO reviews(user_id,destination_id,listing_id,rating,body) VALUES (?,?,?,?,?)").run(user!.id, body.destinationId ?? null, body.listingId ?? null, body.rating, body.body);
  audit(db, user!.id, "review.create", "review", Number(r.lastInsertRowid));
  return { id: Number(r.lastInsertRowid) };
});
