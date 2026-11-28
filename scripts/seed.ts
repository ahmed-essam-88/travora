import crypto from "crypto";
import { openDb } from "../lib/db";
import { seedAll } from "../lib/seed";
import { hashPassword } from "../lib/auth";
const d = openDb();
console.log(seedAll(d, { demo: process.env.SEED_DEMO !== "0" }));
const email = (process.env.ADMIN_EMAIL || "").toLowerCase();
if (email && !d.prepare("SELECT 1 FROM users WHERE email=?").get(email)) {
  const pw = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString("base64url");
  d.prepare("INSERT INTO users(email,name,password_hash,role) VALUES (?,?,?, 'admin')").run(email, "Administrator", hashPassword(pw));
  console.log(`Admin created: ${email}` + (process.env.ADMIN_PASSWORD ? "" : `  password (shown once): ${pw}`));
}
