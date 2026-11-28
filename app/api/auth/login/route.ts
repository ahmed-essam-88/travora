import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { audit } from "@/lib/db";
import { verifyPassword, createSession, setSessionCookie, throttled } from "@/lib/auth";

const schema = z.object({ email: z.string().email().transform((s) => s.toLowerCase()), password: z.string().min(1).max(200) });
export const POST = route({ schema }, ({ req, body, db }) => {
  if (throttled("login:" + body.email) || throttled("loginip:" + (req.headers.get("x-forwarded-for") || "local"), 30)) throw new HttpError(429, "Too many attempts, try again in a few minutes");
  const u = db.prepare("SELECT id,password_hash,disabled,role FROM users WHERE email=?").get(body.email) as any;
  if (!u || u.disabled || !verifyPassword(body.password, u.password_hash)) throw new HttpError(401, "Wrong email or password");
  const admins = (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map((s) => s.trim());
  if (admins.includes(body.email) && u.role !== "admin") { db.prepare("UPDATE users SET role='admin' WHERE id=?").run(u.id); audit(db, u.id, "user.role", "user", u.id, { role: "admin", via: "ADMIN_EMAILS" }); u.role = "admin"; }
  const s = createSession(db, u.id);
  setSessionCookie(s.token, s.expires);
  audit(db, u.id, "user.login", "user", u.id);
  return { ok: true, role: u.role };
});
