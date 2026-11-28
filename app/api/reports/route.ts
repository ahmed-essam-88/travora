import { z } from "zod";
import { route } from "@/lib/api";
export const POST = route({ auth: true, schema: z.object({ targetType: z.enum(["review", "listing"]), targetId: z.coerce.number().int(), reason: z.string().min(5).max(500) }) }, ({ user, body, db }) => {
  db.prepare("INSERT INTO reports(reporter_id,target_type,target_id,reason) VALUES (?,?,?,?)").run(user!.id, body.targetType, body.targetId, body.reason);
  return { ok: true };
});
