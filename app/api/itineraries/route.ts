import { z } from "zod";
import crypto from "crypto";
import { route, HttpError } from "@/lib/api";
import { audit } from "@/lib/db";

const itinSchema = z.object({
  destinationId: z.coerce.number().int(), title: z.string().min(2).max(120),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  budget: z.coerce.number().min(0).optional(), currency: z.string().length(3).default("USD"), interests: z.string().max(200).default(""),
  items: z.array(z.object({ day: z.number().int().min(1).max(60), attractionId: z.number().int(), note: z.string().max(200).default("") })).max(200),
});
export const POST = route({ auth: true, schema: itinSchema }, ({ user, body, db }) => {
  if (body.endDate < body.startDate) throw new HttpError(400, "End date is before start date");
  return db.transaction(() => {
    const r = db.prepare("INSERT INTO itineraries(user_id,destination_id,title,start_date,end_date,budget_cents,currency,interests) VALUES (?,?,?,?,?,?,?,?)")
      .run(user!.id, body.destinationId, body.title, body.startDate, body.endDate, body.budget != null ? Math.round(body.budget * 100) : null, body.currency.toUpperCase(), body.interests);
    const id = Number(r.lastInsertRowid);
    const ins = db.prepare("INSERT INTO itinerary_items(itinerary_id,day,position,attraction_id,note) VALUES (?,?,?,?,?)");
    const pos: Record<number, number> = {};
    for (const it of body.items) {
      const a = db.prepare("SELECT 1 FROM attractions WHERE id=? AND destination_id=?").get(it.attractionId, body.destinationId);
      if (!a) throw new HttpError(400, "Attraction does not belong to this destination");
      pos[it.day] = (pos[it.day] ?? 0) + 1; ins.run(id, it.day, pos[it.day], it.attractionId, it.note);
    }
    audit(db, user!.id, "itinerary.create", "itinerary", id);
    return { id };
  })();
});
export const GET = route({ auth: true }, ({ user, db }) => db.prepare("SELECT id,title,start_date,end_date,share_token FROM itineraries WHERE user_id=? ORDER BY id DESC").all(user!.id));
