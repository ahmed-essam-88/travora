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

export function createSession(d: Database.Database, userId: number) {
  const token = crypto.randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + DAYS * 864e5).toISOString();
  d.prepare("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES (?,?,?)").run(sha(token), userId, expires);
  return { token, expires };
}

export function userFromToken(d: Database.Database, token: string | undefined): User | null {
  if (!token) return null;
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
  if (t) getDb().prepare("DELETE FROM sessions WHERE token_hash=?").run(sha(t));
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
