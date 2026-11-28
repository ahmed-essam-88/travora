import { route } from "@/lib/api";
export const GET = route({ auth: true }, ({ user, db }) => db.prepare("SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 50").all(user!.id));
export const POST = route({ auth: true }, ({ user, db }) => { db.prepare("UPDATE notifications SET read=1 WHERE user_id=?").run(user!.id); return { ok: true }; });
