import bcrypt from "bcryptjs";
import crypto from "crypto";
import { cookies } from "next/headers";
import type Database from "better-sqlite3";
import { getDb } from "./db";

export type User = { id: number; email: string; name: string; role: "traveler" | "provider" | "admin"; lang: string };
const COOKIE = "travora_session";
const DAYS = 14;

export const hashPassword = (pw: string) => bcrypt.hashSync(pw, 12);
export const verifyPassword = (pw: string, hash: string) => bcrypt.compareSync(pw, hash);
const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

// Stateless signed sessions for ephemeral hosting (Vercel): the DB resets on cold starts, a signed cookie does not.
const STATELESS = () => process.env.DEMO_AUTOSEED === "1" && !!process.env.SESSION_SECRET && !(process.env.TURSO_URL && process.env.TURSO_TOKEN);
const sign = (p: string) => crypto.createHmac("sha256", process.env.SESSION_SECRET || "").update(p).digest("base64url");

export function createSession(d: Database.Database, userId: number) {
  if (STATELESS()) {
    const u = d.prepare("SELECT email,name,role,lang FROM users WHERE id=?").get(userId) as any;
    const expires = new Date(Date.now() + DAYS * 864e5).toISOString();
    const p = Buffer.from(JSON.stringify({ e: u.email, n: u.name, r: u.role, l: u.lang, x: expires })).toString("base64url");
    return { token: p + "." + sign(p), expires };
  }
  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + DAYS * 864e5).toISOString();
  d.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES (?,?,?)").run(sha(token), userId, expires);
  return { token, expires };
}

export function userFromToken(d: Database.Database, token: string | undefined): User | null {
  if (!token) return null;
  if (STATELESS()) {
    const [p, sig] = token.split(".");
    if (!p || !sig || sig !== sign(p)) return null;
    let o: any; try { o = JSON.parse(Buffer.from(p, "base64url").toString()); } catch { return null; }
    if (!o.x || o.x < new Date().toISOString()) return null;
    let row = d.prepare("SELECT id,email,name,role,lang FROM users WHERE email=? AND disabled=0").get(o.e) as User | undefined;
    if (!row) {
      d.prepare("INSERT OR IGNORE INTO users(email,name,password_hash,role,lang) VALUES (?,?,?,?,?)").run(o.e, o.n, hashPassword(crypto.randomBytes(16).toString("hex")), o.r, o.l || "en");
      row = d.prepare("SELECT id,email,name,role,lang FROM users WHERE email=? AND disabled=0").get(o.e) as User | undefined;
    }
    return row ?? null;
  }
  const row = d.prepare(
    `SELECT u.id,u.email,u.name,u.role,u.lang FROM sessions s JOIN users u ON u.id=s.user_id
     WHERE s.token_hash=? AND s.expires_at > ? AND u.disabled=0`).get(sha(token), new Date().toISOString()) as User | undefined;
  return row ?? null;
}

export function currentUser(): User | null {
  const t = cookies().get(COOKIE)?.value;
  return userFromToken(getDb(), t);
}

export function setSessionCookie(token: string, expires: string) {
  cookies().set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", expires: new Date(expires),
    secure: process.env.COOKIE_SECURE === "1",
  });
}
export function clearSession() {
  const t = cookies().get(COOKIE)?.value;
  if (t && !STATELESS()) getDb().prepare("DELETE FROM sessions WHERE token_hash=?").run(sha(t));
  cookies().delete(COOKIE);
}

// Simple in-memory login throttle: 8 attempts / 10 min per key.
const attempts = new Map<string, number[]>();
export function throttled(key: string, limit = 8, windowMs = 600000) {
  const now = Date.now();
  const list = (attempts.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now);
  attempts.set(key, list);
  return list.length > limit;
}
export function resetThrottle() { attempts.clear(); }
