import { route } from "@/lib/api";
import { aiStatus } from "@/lib/assistant";
export const GET = route({}, () => aiStatus());
