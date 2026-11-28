import { z } from "zod";
import { route, HttpError } from "@/lib/api";
import { aiStatus, askAssistant } from "@/lib/assistant";
import { throttled } from "@/lib/auth";

export const POST = route({ auth: true, schema: z.object({ question: z.string().min(3).max(600), destinationSlug: z.string().optional() }) }, async ({ user, body, db }) => {
  if (throttled("ai:" + user!.id, 20, 3600000)) throw new HttpError(429, "Hourly assistant limit reached");
  const st = await aiStatus();
  if (!st.available) throw new HttpError(503, st.reason || "AI unavailable");
  const dests = body.destinationSlug
    ? db.prepare("SELECT * FROM destinations WHERE slug=?").all(body.destinationSlug)
    : db.prepare("SELECT * FROM destinations").all();
  const ctx = (dests as any[]).map((d) => {
    const at = db.prepare("SELECT name_en,kind,description_en,visit_hours FROM attractions WHERE destination_id=?").all(d.id) as any[];
    return `${d.name_en}, ${d.country_en}. ${d.summary_en} Culture: ${d.culture_en} Best months (editorial guidance): ${d.best_months}. Season note: ${d.season_en} Attractions: ` +
      at.map((a) => `${a.name_en} (${a.kind}, ~${a.visit_hours}h): ${a.description_en}`).join(" | ");
  }).join("\n");
  const answer = await askAssistant(body.question, ctx);
  return { answer, model: st.model, grounded_on: body.destinationSlug ? "destination data in Travora's database" : "Travora's destination database (no live prices or availability)" };
});
