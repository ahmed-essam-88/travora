import { z } from "zod";
import { route } from "@/lib/api";
export const POST = route({ auth: true, schema: z.object({ kind: z.enum(["destination", "listing"]), targetId: z.coerce.number().int() }) }, ({ user, body, db }) => {
  const del = db.prepare("DELETE FROM favorites WHERE user_id=? AND kind=? AND target_id=?").run(user!.id, body.kind, body.targetId);
  if (del.changes) return { saved: false };
  db.prepare("INSERT INTO favorites(user_id,kind,target_id) VALUES (?,?,?)").run(user!.id, body.kind, body.targetId);
  return { saved: true };
});
