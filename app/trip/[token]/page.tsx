import { notFound } from "next/navigation";
import { getDb } from "@/lib/db";
import { haversineKm } from "@/lib/geo";
import Map from "@/components/Map";
export const dynamic = "force-dynamic";
export default function Shared({ params }: { params: { token: string } }) {
  const db = getDb();
  const it = db.prepare("SELECT i.*, d.name_en, d.lat, d.lon FROM itineraries i JOIN destinations d ON d.id=i.destination_id WHERE i.share_token=?").get(params.token) as any;
  if (!it) notFound();
  const items = db.prepare("SELECT ii.day, ii.note, a.name_en, a.lat, a.lon, a.kind FROM itinerary_items ii JOIN attractions a ON a.id=ii.attraction_id WHERE ii.itinerary_id=? ORDER BY ii.day, ii.position").all(it.id) as any[];
  const days = Array.from(new Set(items.map((i) => i.day)));
  return (<div className="space-y-4"><h1 className="text-3xl font-extrabold">{it.title}</h1><p className="text-slate-600">{it.name_en} · {it.start_date} to {it.end_date} · shared read-only</p>
    <div className="grid gap-6 lg:grid-cols-2"><div className="space-y-3">{days.map((d) => { const di = items.filter((i) => i.day === d); const km = di.reduce((s, x, k) => (k ? s + haversineKm(di[k - 1], x) : s), 0);
      return (<div key={d} className="card p-4"><h2 className="font-bold">Day {d} <span className="text-xs font-normal text-slate-600">~{km.toFixed(1)} km straight-line</span></h2><ol className="list-decimal ps-5 text-sm">{di.map((x, n) => <li key={n}>{x.name_en} <span className="badge">{x.kind}</span></li>)}</ol></div>); })}</div>
      <div className="h-96 overflow-hidden rounded-2xl"><Map center={[it.lat, it.lon]} zoom={12} line pins={items.map((i, n) => ({ lat: i.lat, lon: i.lon, label: i.name_en, n: n + 1 }))} /></div></div></div>);
}
