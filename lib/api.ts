import { NextRequest, NextResponse } from "next/server";
import { ZodError, ZodTypeAny, z } from "zod";
import { currentUser, type User } from "./auth";
import { getDb } from "./db";

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

type Ctx<S extends ZodTypeAny> = { req: NextRequest; user: User | null; body: z.infer<S>; db: ReturnType<typeof getDb>; params: Record<string, string> };

/** Wrap an API route: same-origin check for writes, role check, zod validation, uniform errors. */
export function route<S extends ZodTypeAny>(opts: { roles?: User["role"][]; auth?: boolean; schema?: S },
  fn: (c: Ctx<S>) => Promise<unknown> | unknown) {
  return async (req: NextRequest, { params }: { params: Record<string, string> } = { params: {} }) => {
    try {
      if (!["GET", "HEAD"].includes(req.method)) {
        const origin = req.headers.get("origin");
        const host = req.headers.get("host");
        if (origin && host && new URL(origin).host !== host) throw new HttpError(403, "Cross-origin request blocked");
      }
      const user = currentUser();
      if ((opts.auth || opts.roles) && !user) throw new HttpError(401, "Sign in required");
      if (opts.roles && user && !opts.roles.includes(user.role)) throw new HttpError(403, "Not allowed");
      let body: z.infer<S> = undefined as z.infer<S>;
      if (opts.schema) {
        const raw = ["GET", "DELETE"].includes(req.method) ? Object.fromEntries(req.nextUrl.searchParams) : await req.json().catch(() => ({}));
        body = opts.schema.parse(raw);
      }
      const out = await fn({ req, user, body, db: getDb(), params });
      return out instanceof NextResponse ? out : NextResponse.json(out ?? { ok: true });
    } catch (e) {
      if (e instanceof HttpError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof ZodError) return NextResponse.json({ error: "Invalid input", issues: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 400 });
      console.error(e);
      return NextResponse.json({ error: "Server error" }, { status: 500 });
    }
  };
}
