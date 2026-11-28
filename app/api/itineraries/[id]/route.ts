import { z } from "zod";
import crypto from "crypto";
import { route, HttpError } from "@/lib/api";
import { audit } from "@/lib/db";

const own = (db: any, id: string, uid: number) => { const r = db.prepare("SELECT id,share_token FROM itineraries WHERE id=? AND user_id=?").get(Number(id), uid); if (!r) throw new HttpError(404, "Not found"); return r; };
export const DELETE = route({ auth: true }, ({ user, db, params }) => { own(db, params.id, user!.id); db.prepare("DELETE FROM itineraries WHERE id=?").run(params.id); return { ok: true }; });
// Toggle public share link. Anyone with the link can view (read only).
export const PATCH = route({ auth: true, schema: z.object({ share: z.boolean() }) }, ({ user, body, db, params }) => {
  own(db, params.id, user!.id);
  const token = body.share ? crypto.randomBytes(16).toString("hex") : null;
  db.prepare("UPDATE itineraries SET share_token=? WHERE id=?").run(token, params.id);
  audit(db, user!.id, body.share ? "itinerary.share" : "itinerary.unshare", "itinerary", params.id);
  return { token };
});
