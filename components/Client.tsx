"use client";
import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";

export async function api(url: string, method: string, body?: unknown) {
  const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error ? j.error + (j.issues ? ": " + j.issues.map((i: any) => i.message).join(", ") : "") : "Request failed");
  return j;
}

export function LangToggle({ lang }: { lang: "en" | "ar" }) {
  const router = useRouter();
  return <button className="btn-ghost" aria-label="Switch language" onClick={async () => { await api("/api/lang", "POST", { lang: lang === "en" ? "ar" : "en" }); router.refresh(); }}>{lang === "en" ? "العربية" : "English"}</button>;
}

/** Generic action button: calls an API, then refreshes the server-rendered page. */
export function ApiButton({ url, method = "POST", body, children, danger, confirm }: { url: string; method?: string; body?: unknown; children: ReactNode; danger?: boolean; confirm?: string }) {
  const router = useRouter(); const [pending, start] = useTransition(); const [err, setErr] = useState("");
  return (<span className="inline-flex flex-col">
    <button className={danger ? "btn-danger" : "btn-ghost"} disabled={pending} onClick={() => {
      if (confirm && !window.confirm(confirm)) return;
      start(async () => { try { setErr(""); await api(url, method, body); router.refresh(); } catch (e: any) { setErr(e.message); } });
    }}>{children}</button>
    {err && <span role="alert" className="mt-1 text-xs text-red-700">{err}</span>}
  </span>);
}

export function SignOut({ label }: { label: string }) {
  const router = useRouter();
  return <button className="btn-ghost" onClick={async () => { await api("/api/auth/logout", "POST"); router.push("/"); router.refresh(); }}>{label}</button>;
}

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter(); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [role, setRole] = useState("traveler");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setBusy(true);
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try {
      const r = await api(`/api/auth/${mode}`, "POST", mode === "login" ? { email: f.email, password: f.password } :
        { email: f.email, password: f.password, name: f.name, role, providerName: f.providerName || undefined, providerType: f.providerType || undefined });
      router.push(r.role === "admin" ? "/admin" : r.role === "provider" ? "/provider" : "/account"); router.refresh();
    } catch (e: any) { setErr(e.message); setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="card mx-auto max-w-md space-y-4 p-6">
      {mode === "register" && (<div><label className="label" htmlFor="name">Name</label><input id="name" name="name" required minLength={2} className="input" autoComplete="name" /></div>)}
      <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required className="input" autoComplete="email" /></div>
      <div><label className="label" htmlFor="password">Password {mode === "register" && <span className="font-normal text-slate-500">(10+ characters)</span>}</label>
        <input id="password" name="password" type="password" required minLength={mode === "register" ? 10 : 1} className="input" autoComplete={mode === "login" ? "current-password" : "new-password"} /></div>
      {mode === "register" && (<>
        <div><label className="label" htmlFor="role">I am a</label>
          <select id="role" className="input" value={role} onChange={(e) => setRole(e.target.value)}><option value="traveler">Traveler</option><option value="provider">Provider (hotel, guide, tour company, transport)</option></select></div>
        {role === "provider" && (<>
          <div><label className="label" htmlFor="providerName">Business name</label><input id="providerName" name="providerName" required className="input" /></div>
          <div><label className="label" htmlFor="providerType">Business type</label><select id="providerType" name="providerType" className="input"><option value="hotel">Hotel</option><option value="tour_company">Tour company</option><option value="guide">Tour guide</option><option value="transport">Transport</option><option value="other">Other</option></select></div>
          <p className="text-xs text-slate-600">Provider profiles are reviewed by an administrator before you can publish listings.</p></>)}
      </>)}
      {err && <p role="alert" className="rounded bg-red-50 p-2 text-sm text-red-700">{err}</p>}
      <button className="btn w-full" disabled={busy}>{busy ? "..." : mode === "login" ? "Sign in" : "Create account"}</button>
    </form>);
}

export function BookingForm({ listingId, min, currency, priceCents, bankOption }: { listingId: number; min: string; currency: string; priceCents: number; bankOption: boolean }) {
  const router = useRouter(); const [err, setErr] = useState(""); const [ok, setOk] = useState(""); const [guests, setGuests] = useState(1); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setOk(""); setBusy(true);
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try { const r = await api("/api/bookings", "POST", { listingId, date: f.date, guests: Number(f.guests), notes: f.notes, method: f.method }); setOk(`Request sent. Reference ${r.ref}. It is not confirmed until the provider accepts it.`); router.refresh(); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label" htmlFor="date">Date</label><input id="date" name="date" type="date" min={min} required className="input" /></div>
        <div><label className="label" htmlFor="guests">Guests</label><input id="guests" name="guests" type="number" min={1} max={50} value={guests} onChange={(e) => setGuests(Number(e.target.value) || 1)} className="input" /></div>
      </div>
      <div><label className="label" htmlFor="method">Payment method</label>
        <select id="method" name="method" className="input"><option value="cash_on_arrival">Pay on arrival (cash)</option>{bankOption && <option value="bank_transfer">Bank transfer to the provider</option>}</select></div>
      <div><label className="label" htmlFor="notes">Notes</label><textarea id="notes" name="notes" maxLength={500} className="input" rows={2} /></div>
      <p className="text-sm">Total (provider-stated): <strong>{new Intl.NumberFormat("en", { style: "currency", currency }).format((priceCents * guests) / 100)}</strong></p>
      {err && <p role="alert" className="rounded bg-red-50 p-2 text-sm text-red-700">{err}</p>}
      {ok && <p role="status" className="rounded bg-teal-50 p-2 text-sm text-teal-900">{ok}</p>}
      <button className="btn w-full" disabled={busy}>Request booking</button>
    </form>);
}

export function InlineForm({ url, method = "POST", fields, submit, extra }: { url: string; method?: string; fields: { name: string; label: string; type?: string; placeholder?: string; options?: [string, string][]; required?: boolean }[]; submit: string; extra?: Record<string, unknown> }) {
  const router = useRouter(); const [err, setErr] = useState(""); const [ok, setOk] = useState(""); const [busy, setBusy] = useState(false);
  async function go(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setOk(""); setBusy(true);
    const raw = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    try { await api(url, method, { ...raw, ...extra }); setOk("Saved"); (e.target as HTMLFormElement).reset(); router.refresh(); } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
  return (<form onSubmit={go} className="space-y-3">
    {fields.map((f) => (<div key={f.name}><label className="label" htmlFor={f.name + url}>{f.label}</label>
      {f.options ? <select id={f.name + url} name={f.name} className="input">{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        : f.type === "textarea" ? <textarea id={f.name + url} name={f.name} className="input" rows={3} required={f.required !== false} />
        : <input id={f.name + url} name={f.name} type={f.type || "text"} step={f.type === "number" ? "any" : undefined} placeholder={f.placeholder} className="input" required={f.required !== false} />}</div>))}
    {err && <p role="alert" className="text-sm text-red-700">{err}</p>}{ok && <p role="status" className="text-sm text-teal-800">{ok}</p>}
    <button className="btn" disabled={busy}>{submit}</button></form>);
}

export function FavButton({ kind, targetId, saved }: { kind: "destination" | "listing"; targetId: number; saved: boolean }) {
  const router = useRouter(); const [err, setErr] = useState("");
  return <button className="btn-ghost" aria-pressed={saved} onClick={async () => { try { await api("/api/favorites", "POST", { kind, targetId }); router.refresh(); } catch (e: any) { setErr(e.message); } }}>{saved ? "★ Saved" : "☆ Save"}{err && <span className="sr-only">{err}</span>}</button>;
}
