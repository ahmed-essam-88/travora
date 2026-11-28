import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { audit } from "@/lib/db";

const schema = z.object({ price: z.coerce.number().min(0).max(1_000_000).optional(), title: z.string().min(3).max(150).optional(), close: z.boolean().optional() });
export const PATCH = route({ roles: ["provider"], schema }, ({ user, body, db, params }) => {
  const l = db.prepare("SELECT l.id FROM listings l JOIN providers p ON p.id=l.provider_id WHERE l.id=? AND p.user_id=?").get(Number(params.id), user!.id);
  if (!l) throw new HttpError(404, "Not found");
  if (body.price !== undefined) db.prepare("UPDATE listings SET price_cents=? WHERE id=?").run(Math.round(body.price * 100), params.id);
  if (body.title) db.prepare("UPDATE listings SET title=? WHERE id=?").run(body.title, params.id);
  if (body.close) db.prepare("UPDATE listings SET status='closed' WHERE id=?").run(params.id);
  audit(db, user!.id, "listing.update", "listing", params.id, body);
  return { ok: true };
});
