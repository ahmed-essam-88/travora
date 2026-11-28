import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { audit, notify } from "@/lib/db";

const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("provider_status"), id: z.number().int(), status: z.enum(["approved", "rejected"]) }),
  z.object({ action: z.literal("listing_status"), id: z.number().int(), status: z.enum(["published", "closed"]) }),
  z.object({ action: z.literal("user_disabled"), id: z.number().int(), disabled: z.boolean() }),
  z.object({ action: z.literal("review_status"), id: z.number().int(), status: z.enum(["visible", "hidden"]) }),
  z.object({ action: z.literal("report_status"), id: z.number().int(), status: z.enum(["resolved", "dismissed"]) }),
  z.object({ action: z.literal("payment"), id: z.number().int(), to: z.enum(["verified", "failed", "refunded"]) }),
  z.object({ action: z.literal("setting"), key: z.enum(["site_notice"]), value: z.string().max(300) }),
]);
export const POST = route({ roles: ["admin"], schema }, ({ user, body, db }) => {
  const me = user!.id;
  switch (body.action) {
    case "provider_status": {
      const p = db.prepare("SELECT user_id FROM providers WHERE id=?").get(body.id) as any;
      if (!p) throw new HttpError(404, "Not found");
      db.prepare("UPDATE providers SET status=? WHERE id=?").run(body.status, body.id);
      notify(db, p.user_id, `Your provider profile was ${body.status}.`); break;
    }
    case "listing_status": db.prepare("UPDATE listings SET status=? WHERE id=?").run(body.status, body.id); break;
    case "user_disabled":
      if (body.id === me) throw new HttpError(400, "You cannot disable yourself");
      db.prepare("UPDATE users SET disabled=? WHERE id=?").run(body.disabled ? 1 : 0, body.id);
      if (body.disabled) db.prepare("DELETE FROM sessions WHERE user_id=?").run(body.id); break;
    case "review_status": db.prepare("UPDATE reviews SET status=? WHERE id=?").run(body.status, body.id); break;
    case "report_status": db.prepare("UPDATE reports SET status=? WHERE id=?").run(body.status, body.id); break;
    case "payment": {
      const p = db.prepare("SELECT * FROM payments WHERE id=?").get(body.id) as any;
      if (!p) throw new HttpError(404, "Not found");
      const allowed: Record<string, string[]> = { verified: ["pending", "awaiting_verification"], failed: ["pending", "awaiting_verification"], refunded: ["refund_requested"] };
      if (!allowed[body.to].includes(p.status)) throw new HttpError(409, `Cannot move a ${p.status} payment to ${body.to}`);
      db.prepare("UPDATE payments SET status=?, verified_by=?, updated_at=datetime('now') WHERE id=?").run(body.to, me, body.id);
      break;
    }
    case "setting": db.prepare("INSERT INTO settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(body.key, body.value); break;
  }
  audit(db, me, "admin." + body.action, "admin", null, body);
  return { ok: true };
});
