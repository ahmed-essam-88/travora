import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { uploadDir } from "@/lib/files";
export async function GET(_: Request, { params }: { params: { name: string } }) {
  if (!/^[a-f0-9]{24}\.(png|jpg|webp)$/.test(params.name)) return new NextResponse("Not found", { status: 404 });
  const p = path.join(uploadDir(), params.name);
  if (!fs.existsSync(p)) return new NextResponse("Not found", { status: 404 });
  const type = params.name.endsWith("png") ? "image/png" : params.name.endsWith("webp") ? "image/webp" : "image/jpeg";
  return new NextResponse(fs.readFileSync(p), { headers: { "Content-Type": type, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff" } });
}
