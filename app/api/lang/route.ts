import { z } from "zod";
import { cookies } from "next/headers";
import { route } from "@/lib/api";
export const POST = route({ schema: z.object({ lang: z.enum(["en", "ar"]) }) }, ({ body }) => {
  cookies().set("lang", body.lang, { path: "/", maxAge: 31536000, sameSite: "lax" });
  return { ok: true };
});
