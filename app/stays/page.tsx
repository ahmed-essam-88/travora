import Link from "next/link";
import { getDb } from "@/lib/db";
import { getLang, t } from "@/lib/i18n";
import { pick, ratingFor } from "@/lib/queries";
import { fmt } from "@/lib/money";

export default function Stays({ searchParams }: { searchParams: { kind?: string; dest?: string; max?: string; q?: string } }) {
  const lang = getLang(); const L = t(lang); const db = getDb();
  const where = ["l.status='published'", "pr.status='approved'"]; const args: any[] = [];
  if (searchParams.kind) { where.push("l.kind=?"); args.push(searchParams.kind); }
  if (searchParams.dest) { where.push("d.slug=?"); args.push(searchParams.dest); }
  if (searchParams.max && Number(searchParams.max) > 0) { where.push("l.price_cents<=?"); args.push(Math.round(Number(searchParams.max) * 100)); }
  if (searchParams.q) { where.push("l.title LIKE ?"); args.push(`%${searchParams.q}%`); }
  const rows = db.prepare(`SELECT l.*, d.name_en, d.name_ar, pr.name provider FROM listings l JOIN providers pr ON pr.id=l.provider_id JOIN destinations d ON d.id=l.destination_id WHERE ${where.join(" AND ")} ORDER BY l.id DESC`).all(...args) as any[];
  const dests = db.prepare("SELECT slug,name_en,name_ar FROM destinations ORDER BY name_en").all() as any[];
  return (<div><h1 className="mb-2 text-3xl font-extrabold">{L.stays}</h1>
    <p className="mb-4 rounded bg-sand-100 p-3 text-sm">{L.notVerified}</p>
    <form className="card mb-6 grid gap-3 p-4 sm:grid-cols-5" role="search">
      <input name="q" defaultValue={searchParams.q} placeholder={L.search} aria-label={L.search} className="input" />
      <select name="kind" defaultValue={searchParams.kind || ""} aria-label="Type" className="input"><option value="">{L.all}</option>{["hotel", "tour", "activity", "guide", "transport", "package"].map((k) => <option key={k}>{k}</option>)}</select>
      <select name="dest" defaultValue={searchParams.dest || ""} aria-label="Destination" className="input"><option value="">{L.all}</option>{dests.map((d) => <option key={d.slug} value={d.slug}>{pick(lang, d.name_en, d.name_ar)}</option>)}</select>
      <input name="max" type="number" min="0" defaultValue={searchParams.max} placeholder="Max price" aria-label="Max price" className="input" />
      <button className="btn">{L.search}</button></form>
    {rows.length === 0 && <p>No listings match.</p>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{rows.map((l) => { const r = ratingFor("listing_id", l.id); return (
      <Link key={l.id} href={`/stays/${l.id}`} className="card overflow-hidden hover:shadow-md">
        {l.image_path ? <img src={`/api/files/${l.image_path}`} alt="" className="h-36 w-full object-cover" /> : <div className="h-36 bg-gradient-to-br from-teal-100 to-sand-300" />}
        <div className="p-4"><p className="text-xs uppercase text-teal-700">{l.kind}{l.is_demo ? <span className="badge ms-2">{L.demo}</span> : null}</p><h2 className="font-bold">{l.title}</h2>
          <p className="text-sm text-slate-600">{pick(lang, l.name_en, l.name_ar)} · {l.provider}</p><p className="mt-1 text-sm">{L.price}: <strong>{fmt(l.price_cents, l.currency)}</strong></p>{r.n ? <p className="text-xs">★ {r.avg} ({r.n})</p> : null}</div></Link>); })}</div></div>);
}
