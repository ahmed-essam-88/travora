import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { audit, notify } from "@/lib/db";
import { cancelBooking } from "@/lib/booking";

const schema = z.object({ action: z.enum(["cancel", "confirm", "reject"]) });
export const PATCH = route({ auth: true, schema }, ({ user, body, db, params }) => {
  const id = Number(params.id);
  if (body.action === "cancel") return cancelBooking(db, id, user!.id, user!.role);
  const b = db.prepare(`SELECT b.*, pr.user_id AS provider_user FROM bookings b JOIN listings l ON l.id=b.listing_id JOIN providers pr ON pr.id=l.provider_id WHERE b.id=?`).get(id) as any;
  if (!b) throw new HttpError(404, "Not found");
  if (user!.role !== "admin" && b.provider_user !== user!.id) throw new HttpError(403, "Not allowed");
  if (b.status !== "pending") throw new HttpError(409, "Only pending bookings can be changed");
  if (body.action === "confirm") {
    db.prepare("UPDATE bookings SET status='confirmed' WHERE id=?").run(id);
    notify(db, b.user_id, `Booking ${b.ref} was confirmed by the provider.`);
  } else {
    return cancelBooking(db, id, user!.id, user!.role).status && (db.prepare("UPDATE bookings SET status='rejected' WHERE id=?").run(id), { status: "rejected" });
  }
  audit(db, user!.id, "booking." + body.action, "booking", id);
  return { status: "confirmed" };
});
