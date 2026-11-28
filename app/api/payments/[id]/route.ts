import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { audit } from "@/lib/db";

// Traveler submits a bank-transfer reference. This does NOT mark anything paid: an admin/owner must verify it.
const schema = z.object({ reference: z.string().min(4).max(80) });
export const POST = route({ auth: true, schema }, ({ user, body, db, params }) => {
  const p = db.prepare(`SELECT p.*, b.user_id FROM payments p JOIN bookings b ON b.id=p.booking_id WHERE p.booking_id=?`).get(Number(params.id)) as any;
  if (!p || p.user_id !== user!.id) throw new HttpError(404, "Not found");
  if (p.method !== "bank_transfer") throw new HttpError(400, "This booking is not a bank transfer");
  if (!["pending", "awaiting_verification"].includes(p.status)) throw new HttpError(409, "Payment already processed");
  db.prepare("UPDATE payments SET reference=?, status='awaiting_verification', updated_at=datetime('now') WHERE id=?").run(body.reference, p.id);
  audit(db, user!.id, "payment.reference", "payment", p.id);
  return { status: "awaiting_verification" };
});
