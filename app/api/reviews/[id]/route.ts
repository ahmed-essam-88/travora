import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { audit } from "@/lib/db";
export const PATCH = route({ roles: ["provider"], schema: z.object({ response: z.string().min(2).max(1000) }) }, ({ user, body, db, params }) => {
  const r = db.prepare(`SELECT r.id FROM reviews r JOIN listings l ON l.id=r.listing_id JOIN providers p ON p.id=l.provider_id WHERE r.id=? AND p.user_id=?`).get(Number(params.id), user!.id);
  if (!r) throw new HttpError(404, "Not found");
  db.prepare("UPDATE reviews SET provider_response=? WHERE id=?").run(body.response, params.id);
  audit(db, user!.id, "review.respond", "review", params.id);
  return { ok: true };
});
