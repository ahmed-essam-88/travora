import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { route, HttpError } from "@/lib/api";
import { audit } from "@/lib/db";
import { uploadDir } from "@/lib/files";

function sniff(b: Buffer): "png" | "jpg" | "webp" | null {
  if (b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.slice(0, 4).toString() === "RIFF" && b.slice(8, 12).toString() === "WEBP") return "webp";
  return null;
}
export const POST = route({ roles: ["provider"] }, async ({ req, user, db, params }) => {
  const l = db.prepare("SELECT l.id FROM listings l JOIN providers p ON p.id=l.provider_id WHERE l.id=? AND p.user_id=?").get(Number(params.id), user!.id);
  if (!l) throw new HttpError(404, "Not found");
  const form = await req.formData();
  const f = form.get("file");
  if (!(f instanceof File)) throw new HttpError(400, "No file");
  if (f.size > 2 * 1024 * 1024) throw new HttpError(413, "Max 2 MB");
  const buf = Buffer.from(await f.arrayBuffer());
  const ext = sniff(buf); // content is checked, the client file name and type are ignored
  if (!ext) throw new HttpError(400, "Only PNG, JPEG or WebP images");
  const name = crypto.randomBytes(12).toString("hex") + "." + ext;
  fs.mkdirSync(uploadDir(), { recursive: true });
  fs.writeFileSync(path.join(uploadDir(), name), buf);
  db.prepare("UPDATE listings SET image_path=? WHERE id=?").run(name, params.id);
  audit(db, user!.id, "listing.image", "listing", params.id);
  return NextResponse.json({ file: name });
});
