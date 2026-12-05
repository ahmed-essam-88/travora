"use client";
import { useState } from "react";
import { api } from "@/components/Client";
export default function Chat({ dests, available }: { dests: { slug: string; name_en: string }[]; available: boolean }) {
  const [log, setLog] = useState<{ q: string; a: string; meta?: string }[]>([]); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function ask(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = e.currentTarget; const d = Object.fromEntries(new FormData(f)) as Record<string, string>; setBusy(true); setErr("");
    try { const r = await api("/api/assistant", "POST", { question: d.question, destinationSlug: d.dest || undefined }); setLog((l) => [...l, { q: d.question, a: r.answer, meta: `${r.model} · ${r.grounded_on}` }]); f.reset(); }
    catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
  return (<div className="space-y-4">
    {log.map((m, i) => (<div key={i} className="card p-4"><p className="font-semibold">{m.q}</p><p className="mt-2 whitespace-pre-wrap text-sm">{m.a}</p><p className="mt-2 text-xs text-slate-500">AI-generated, estimate only. {m.meta}</p></div>))}
    <form onSubmit={ask} className="card space-y-3 p-4">
      <label className="label" htmlFor="dest">Destination (optional)</label><select id="dest" name="dest" className="input"><option value="">Any</option>{dests.map((d) => <option key={d.slug} value={d.slug}>{d.name_en}</option>)}</select>
      <label className="label" htmlFor="question">Your question</label><textarea id="question" name="question" required minLength={3} maxLength={600} rows={3} className="input" placeholder="Suggest a 3-day plan for Luxor focused on history" />
      {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
      <button className="btn" disabled={busy || !available}>{busy ? "Thinking (free shared service, may take a while)..." : "Ask"}</button></form></div>);
}
