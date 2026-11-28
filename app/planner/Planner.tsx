"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import Map from "@/components/Map";
import { api } from "@/components/Client";
import { haversineKm } from "@/lib/geo";

type Att = { id: number; destination_id: number; name_en: string; name_ar: string; kind: string; lat: number; lon: number; visit_hours: number };
type Item = { att: Att; day: number };

export default function Planner({ dests, atts, initial, lang, signedIn }: { dests: any[]; atts: Att[]; initial?: string; lang: "en" | "ar"; signedIn: boolean }) {
  const [destId, setDestId] = useState(dests.find((d) => d.slug === initial)?.id ?? dests[0].id);
  const [start, setStart] = useState(new Date().toISOString().slice(0, 10)); const [end, setEnd] = useState(new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10));
  const [interests, setInterests] = useState<string[]>([]); const [budget, setBudget] = useState(""); const [title, setTitle] = useState("My trip");
  const [items, setItems] = useState<Item[]>([]); const [activeDay, setActiveDay] = useState(1); const [msg, setMsg] = useState(""); const [err, setErr] = useState("");
  const dest = dests.find((d) => d.id === destId);
  const nm = (a: { name_en: string; name_ar: string }) => (lang === "ar" ? a.name_ar : a.name_en);
  const days = Math.max(1, Math.min(30, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 864e5) + 1));
  const kinds = ["history", "culture", "nature", "food", "shopping", "views"];
  const available = useMemo(() => atts.filter((a) => a.destination_id === destId && (interests.length === 0 || interests.includes(a.kind)) && !items.some((i) => i.att.id === a.id)), [atts, destId, interests, items]);
  const dayItems = (d: number) => items.filter((i) => i.day === d);
  const dayKm = (d: number) => dayItems(d).reduce((s, it, k, arr) => (k ? s + haversineKm(arr[k - 1].att, it.att) : s), 0);
  const dayHours = (d: number) => dayItems(d).reduce((s, i) => s + i.att.visit_hours, 0);
  function move(item: Item, dir: -1 | 1) {
    setItems((all) => { const same = all.filter((i) => i.day === item.day); const idx = same.indexOf(item); const j = idx + dir; if (j < 0 || j >= same.length) return all;
      const swap = [...same]; [swap[idx], swap[j]] = [swap[j], swap[idx]]; const others = all.filter((i) => i.day !== item.day); return [...others, ...swap].sort((a, b) => a.day - b.day || 0); });
  }
  async function save() {
    setErr(""); setMsg("");
    try { const r = await api("/api/itineraries", "POST", { destinationId: destId, title, startDate: start, endDate: end, budget: budget ? Number(budget) : undefined, interests: interests.join(","), items: items.map((i) => ({ day: i.day, attractionId: i.att.id })) }); setMsg(`Saved (#${r.id}). Find it in My account, where you can share it.`); }
    catch (e: any) { setErr(e.message); }
  }
  const pins = dayItems(activeDay).map((i, n) => ({ lat: i.att.lat, lon: i.att.lon, label: nm(i.att), n: n + 1 }));
  return (<div className="space-y-6"><h1 className="text-3xl font-extrabold">{lang === "ar" ? "مخطط الرحلة" : "Trip planner"}</h1>
    <div className="card grid gap-3 p-4 sm:grid-cols-4">
      <div><label className="label" htmlFor="dest">Destination</label><select id="dest" className="input" value={destId} onChange={(e) => { setDestId(Number(e.target.value)); setItems([]); }}>{dests.map((d) => <option key={d.id} value={d.id}>{nm(d)}</option>)}</select></div>
      <div><label className="label" htmlFor="s">From</label><input id="s" type="date" className="input" value={start} onChange={(e) => setStart(e.target.value)} /></div>
      <div><label className="label" htmlFor="e">To</label><input id="e" type="date" className="input" min={start} value={end} onChange={(e) => setEnd(e.target.value)} /></div>
      <div><label className="label" htmlFor="b">Your budget (USD, your own figure)</label><input id="b" type="number" min="0" className="input" value={budget} onChange={(e) => setBudget(e.target.value)} /></div>
      <fieldset className="sm:col-span-4"><legend className="label">Interests</legend><div className="flex flex-wrap gap-2">{kinds.map((k) => (<label key={k} className="badge cursor-pointer"><input type="checkbox" className="me-1" checked={interests.includes(k)} onChange={() => setInterests((x) => x.includes(k) ? x.filter((y) => y !== k) : [...x, k])} />{k}</label>))}</div></fieldset>
    </div>
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div className="card p-4"><h2 className="mb-2 font-bold">Add attractions to day {activeDay}</h2>
          {available.length === 0 && <p className="text-sm text-slate-600">Nothing left that matches your interests.</p>}
          <ul className="space-y-2">{available.map((a) => (<li key={a.id} className="flex items-center justify-between gap-2 text-sm"><span>{nm(a)} <span className="badge">{a.kind}</span> <span className="text-xs text-slate-500">~{a.visit_hours}h</span></span><button className="btn-ghost" onClick={() => setItems((x) => [...x, { att: a, day: activeDay }])}>Add</button></li>))}</ul></div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Days">{Array.from({ length: days }, (_, i) => i + 1).map((d) => (<button key={d} role="tab" aria-selected={d === activeDay} onClick={() => setActiveDay(d)} className={d === activeDay ? "btn" : "btn-ghost"}>Day {d}</button>))}</div>
        {Array.from({ length: days }, (_, i) => i + 1).map((d) => (<div key={d} className="card p-4"><h3 className="font-bold">Day {d} <span className="text-xs font-normal text-slate-600">~{dayHours(d).toFixed(1)} h visiting · ~{dayKm(d).toFixed(1)} km straight-line between stops</span></h3>
          <ol className="mt-2 space-y-1">{dayItems(d).map((it, n, arr) => (<li key={it.att.id} className="flex items-center justify-between gap-2 text-sm"><span>{n + 1}. {nm(it.att)}{n > 0 && <span className="text-xs text-slate-500"> (+{haversineKm(arr[n - 1].att, it.att).toFixed(1)} km)</span>}</span>
            <span className="flex gap-1"><button className="btn-ghost" aria-label="Move up" onClick={() => move(it, -1)}>↑</button><button className="btn-ghost" aria-label="Move down" onClick={() => move(it, 1)}>↓</button>
              {d < days && <button className="btn-ghost" onClick={() => setItems((x) => x.map((y) => y === it ? { ...y, day: d + 1 } : y))}>→ Day {d + 1}</button>}<button className="btn-danger" aria-label="Remove" onClick={() => setItems((x) => x.filter((y) => y !== it))}>✕</button></span></li>))}
            {dayItems(d).length === 0 && <li className="text-sm text-slate-500">Empty</li>}</ol></div>))}
        <p className="text-xs text-slate-600">Distances are straight-line estimates from coordinates, not driving or walking times. Travora has no live prices, so it does not compute a cost total: compare your budget with provider listings yourself.</p>
        <div className="card space-y-2 p-4"><label className="label" htmlFor="t">Trip name</label><input id="t" className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
          {signedIn ? <button className="btn" onClick={save} disabled={items.length === 0}>Save itinerary</button> : <p className="text-sm"><Link className="underline" href="/login">Sign in</Link> to save and share.</p>}
          {msg && <p role="status" className="text-sm text-teal-800">{msg}</p>}{err && <p role="alert" className="text-sm text-red-700">{err}</p>}</div>
      </div>
      <div className="sticky top-4 h-[28rem] self-start overflow-hidden rounded-2xl"><Map key={destId + "-" + activeDay + "-" + pins.length} center={pins[0] ? [pins[0].lat, pins[0].lon] : [dest.lat, dest.lon]} zoom={pins.length > 1 ? 13 : 12} pins={pins.length ? pins : atts.filter((a) => a.destination_id === destId).map((a) => ({ lat: a.lat, lon: a.lon, label: nm(a) }))} line /></div>
    </div></div>);
}
