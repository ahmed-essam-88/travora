import { route } from "@/lib/api";
import { clearSession } from "@/lib/auth";
export const POST = route({}, () => { clearSession(); return { ok: true }; });
