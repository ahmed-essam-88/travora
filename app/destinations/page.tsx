import Link from "next/link";
import { getDb } from "@/lib/db";
import { getLang, t } from "@/lib/i18n";
import { pick, monthList, ratingFor } from "@/lib/queries";

export default function Destinations({ searchParams }: { searchParams: { q?: string; region?: string; tag?: string; month?: string } }) {
  const lang = getLang(); const L = t(lang); const db = getDb();
  let rows = db.prepare("SELECT * FROM destinations ORDER BY name_en").all() as any[];
  const q = (searchParams.q || "").trim().toLowerCase();
  if (q) rows = rows.filter((d) => [d.name_en, d.name_ar, d.country_en, d.country_ar, d.summary_en].join(" ").toLowerCase().includes(q));
  if (searchParams.region) rows = rows.filter((d) => d.region === searchParams.region);
  if (searchParams.tag) rows = rows.filter((d) => d.tags.split(",").includes(searchParams.tag));
  if (searchParams.month) rows = rows.filter((d) => d.best_months.split(",").includes(searchParams.month));
  const regions = Array.from(new Set((db.prepare("SELECT region FROM destinations").all() as any[]).map((r) => r.region)));
  const tags = ["history", "culture", "food", "beach", "nature", "shopping", "views"];
  return (<div>
    <h1 className="mb-4 text-3xl font-extrabold">{L.destinations}</h1>
    <form className="card mb-6 grid gap-3 p-4 sm:grid-cols-5" role="search">
      <input name="q" defaultValue={searchParams.q} placeholder={L.search} aria-label={L.search} className="input sm:col-span-2" />
      <select name="region" defaultValue={searchParams.region || ""} aria-label="Region" className="input"><option value="">{L.all}</option>{regions.map((r) => <option key={r}>{r}</option>)}</select>
      <select name="tag" defaultValue={searchParams.tag || ""} aria-label="Interest" className="input"><option value="">{L.all}</option>{tags.map((x) => <option key={x}>{x}</option>)}</select>
      <select name="month" defaultValue={searchParams.month || ""} aria-label="Month" className="input"><option value="">{L.bestTime}</option>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{monthList(String(i + 1), lang)}</option>)}</select>
      <button className="btn sm:col-span-5">{L.search}</button>
    </form>
    {rows.length === 0 && <p>No destinations match.</p>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((d) => { const r = ratingFor("destination_id", d.id); return (
        <Link key={d.id} href={`/destinations/${d.slug}`} className="card p-5 transition hover:shadow-md">
          <h2 className="text-xl font-bold">{pick(lang, d.name_en, d.name_ar)}</h2><p className="text-sm text-slate-600">{pick(lang, d.country_en, d.country_ar)}</p>
          <p className="mt-2 line-clamp-3 text-sm">{pick(lang, d.summary_en, d.summary_ar)}</p>
          <p className="mt-3 flex flex-wrap gap-1">{d.tags.split(",").map((x: string) => <span key={x} className="badge">{x}</span>)}</p>
          <p className="mt-2 text-xs text-slate-600">{L.bestTime}: {monthList(d.best_months, lang)}{r.n ? ` · ★ ${r.avg} (${r.n})` : ""}</p></Link>); })}
    </div></div>);
}
