import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { audit } from "@/lib/db";

const schema = z.object({ from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), capacity: z.coerce.number().int().min(0).max(1000) });
export const POST = route({ roles: ["provider"], schema }, ({ user, body, db, params }) => {
  const l = db.prepare("SELECT l.id FROM listings l JOIN providers p ON p.id=l.provider_id WHERE l.id=? AND p.user_id=?").get(Number(params.id), user!.id);
  if (!l) throw new HttpError(404, "Not found");
  const a = new Date(body.from + "T00:00:00Z"), b = new Date(body.to + "T00:00:00Z");
  const days = Math.round((b.getTime() - a.getTime()) / 864e5) + 1;
  if (days < 1 || days > 366) throw new HttpError(400, "Range must be 1 to 366 days");
  const up = db.prepare("INSERT INTO availability(listing_id,date,capacity_remaining) VALUES (?,?,?) ON CONFLICT(listing_id,date) DO UPDATE SET capacity_remaining=excluded.capacity_remaining");
  db.transaction(() => { for (let i = 0; i < days; i++) up.run(params.id, new Date(a.getTime() + i * 864e5).toISOString().slice(0, 10), body.capacity); })();
  audit(db, user!.id, "availability.set", "listing", params.id, body);
  return { days };
});
