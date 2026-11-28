import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { audit } from "@/lib/db";
import { hashPassword, createSession, setSessionCookie, throttled } from "@/lib/auth";

const schema = z.object({
  email: z.string().email().max(200).transform((s) => s.toLowerCase()),
  name: z.string().min(2).max(100),
  password: z.string().min(10, "Password must be at least 10 characters").max(200),
  role: z.enum(["traveler", "provider"]).default("traveler"),
  providerName: z.string().min(2).max(120).optional(),
  providerType: z.enum(["hotel", "tour_company", "guide", "transport", "other"]).optional(),
});

export const POST = route({ schema }, ({ req, body, db }) => {
  if (throttled("reg:" + (req.headers.get("x-forwarded-for") || "local"), 10)) throw new HttpError(429, "Too many attempts, try later");
  if (db.prepare("SELECT 1 FROM users WHERE email=?").get(body.email)) throw new HttpError(409, "An account with this email already exists");
  if (body.role === "provider" && (!body.providerName || !body.providerType)) throw new HttpError(400, "Provider name and type required");
  // Owner-controlled admin: emails listed in ADMIN_EMAILS (server env) become administrators when they register.
  const admins = (process.env.ADMIN_EMAILS || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
  const role = admins.includes(body.email) ? "admin" : body.role;
  const id = db.transaction(() => {
    const r = db.prepare("INSERT INTO users(email,name,password_hash,role) VALUES (?,?,?,?)").run(body.email, body.name, hashPassword(body.password), role);
    const uid = Number(r.lastInsertRowid);
    if (role === "provider") db.prepare("INSERT INTO providers(user_id,name,type) VALUES (?,?,?)").run(uid, body.providerName, body.providerType);
    audit(db, uid, "user.register", "user", uid, { role });
    return uid;
  })();
  const s = createSession(db, id);
  setSessionCookie(s.token, s.expires);
  return { ok: true, role };
});
