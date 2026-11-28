import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { audit } from "@/lib/db";

const schema = z.object({
  destinationId: z.coerce.number().int().positive(),
  kind: z.enum(["hotel", "tour", "activity", "guide", "transport", "package"]),
  title: z.string().min(3).max(150),
  description: z.string().max(2000).default(""),
  price: z.coerce.number().min(0).max(1_000_000),
  currency: z.string().length(3).default("USD"),
  dailyCapacity: z.coerce.number().int().min(1).max(1000),
  cancellationPolicy: z.enum(["free_24h", "free_72h", "non_refundable"]),
});
export const POST = route({ roles: ["provider"], schema }, ({ user, body, db }) => {
  const pr = db.prepare("SELECT id,status FROM providers WHERE user_id=?").get(user!.id) as any;
  if (!pr) throw new HttpError(400, "No provider profile");
  if (pr.status !== "approved") throw new HttpError(403, "Your provider profile must be approved by an admin before publishing");
  const r = db.prepare(`INSERT INTO listings(provider_id,destination_id,kind,title,description,price_cents,currency,daily_capacity,cancellation_policy,status)
    VALUES (?,?,?,?,?,?,?,?,?, 'pending_review')`).run(pr.id, body.destinationId, body.kind, body.title, body.description, Math.round(body.price * 100), body.currency.toUpperCase(), body.dailyCapacity, body.cancellationPolicy);
  audit(db, user!.id, "listing.create", "listing", Number(r.lastInsertRowid));
  return { id: Number(r.lastInsertRowid), status: "pending_review" };
});
