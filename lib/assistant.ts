export type AiStatus = { available: boolean; model: string; url: string; reason?: string; models?: string[] };
// Free hosted AI gateway (no local server needed). Override with OLLAMA_URL if you self-host.
const url = () => process.env.OLLAMA_URL || "https://ahmed-essam-portfolio-tau.vercel.app";
const model = () => process.env.OLLAMA_MODEL || "llama3.2:3b";

export async function aiStatus(): Promise<AiStatus> {
  try {
    const r = await fetch(url() + "/api/tags", { signal: AbortSignal.timeout(2500) });
    if (!r.ok) return { available: false, model: model(), url: url(), reason: "Ollama responded with HTTP " + r.status };
    const j: any = await r.json();
    const models: string[] = (j.models || []).map((m: any) => m.name);
    if (!models.includes(model()) && !models.includes(model() + ":latest"))
      return { available: false, model: model(), url: url(), models, reason: `Model "${model()}" is not installed. Run: ollama pull ${model()}` };
    return { available: true, model: model(), url: url(), models };
  } catch {
    return { available: false, model: model(), url: url(), reason: "The free AI service did not answer. Try again in a moment. Travora never fakes AI answers." };
  }
}

export async function askAssistant(question: string, context: string): Promise<string> {
  const system = [
    "You are Travora's travel assistant. Answer using the REFERENCE DATA below when it covers the question.",
    "Rules: do not invent prices, opening hours, availability, visa rules or safety claims. If something is time-sensitive or not in the reference data, say it must be checked with an official source.",
    "Label any estimate as an estimate. Keep answers short and practical. Reply in the language of the question.",
    "REFERENCE DATA:\n" + context,
  ].join("\n");
  const r = await fetch(url() + "/api/chat", {
    method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(110000),
    body: JSON.stringify({ model: model(), stream: false, messages: [{ role: "system", content: system }, { role: "user", content: question }] }),
  });
  if (!r.ok) throw new Error("Model server error " + r.status);
  const j: any = await r.json();
  return String(j.message?.content ?? "").trim();
}
