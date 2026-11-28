import type Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { hashPassword } from "./auth";

/** Destinations + attractions are editorial reference data. Demo providers/listings are flagged is_demo=1 and shown as DEMO in the UI. */
export function seedAll(d: Database.Database, opts: { demo?: boolean } = { demo: true }) {
  const have = d.prepare("SELECT COUNT(*) c FROM destinations").get() as { c: number };
  if (have.c > 0) return { skipped: true };
  const data = JSON.parse(fs.readFileSync(path.join(process.cwd(), "data", "destinations.json"), "utf8"));
  const insD = d.prepare(`INSERT INTO destinations(slug,name_en,name_ar,country_en,country_ar,region,lat,lon,summary_en,summary_ar,culture_en,culture_ar,best_months,season_en,season_ar,tags,wikipedia_url)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const insA = d.prepare("INSERT INTO attractions(destination_id,name_en,name_ar,kind,lat,lon,description_en,visit_hours) VALUES (?,?,?,?,?,?,?,?)");
  d.transaction(() => {
    for (const x of data) {
      const id = Number(insD.run(x.slug, x.en, x.ar, x.cen, x.car, x.region, x.lat, x.lon, x.sen, x.sar, x.cuen, x.cuar, x.months, x.sea_en, x.sea_ar, x.tags, x.wiki).lastInsertRowid);
      for (const a of x.att) insA.run(id, a[0], a[1], a[2], a[3], a[4], a[5], a[6]);
    }
  })();
  if (opts.demo) seedDemo(d);
  return { skipped: false, destinations: data.length };
}

function seedDemo(d: Database.Database) {
  // Demo users have random, unusable passwords: nobody can sign in as them.
  const unusable = () => hashPassword(Math.random().toString(36) + Date.now());
  if (process.env.DEMO_AUTOSEED === "1") {
    // Public demo sign-ins (fake data only). Shown on the login page when DEMO_AUTOSEED=1.
    d.prepare("INSERT INTO users(email,name,password_hash,role) VALUES (?,?,?, 'traveler')").run("traveler@travora.demo", "Demo Traveler", hashPassword("TravoraDemo2026"));
  }
  const u = d.prepare("INSERT INTO users(email,name,password_hash,role) VALUES (?,?,?, 'provider')").run(process.env.DEMO_AUTOSEED === "1" ? "provider@travora.demo" : "demo-provider@travora.invalid", "Demo Provider", process.env.DEMO_AUTOSEED === "1" ? hashPassword("TravoraDemo2026") : unusable());
  const pr = d.prepare("INSERT INTO providers(user_id,name,type,description,country,city,status,is_demo) VALUES (?,?,?,?,?,?, 'approved',1)")
    .run(Number(u.lastInsertRowid), "Demo Travel Co. (sample data)", "tour_company", "Sample provider used to demonstrate the booking flow. Not a real business.", "-", "-");
  const pid = Number(pr.lastInsertRowid);
  const dests = d.prepare("SELECT id,name_en FROM destinations WHERE slug IN ('cairo','alexandria','luxor','istanbul','paris','tokyo')").all() as { id: number; name_en: string }[];
  const insL = d.prepare(`INSERT INTO listings(provider_id,destination_id,kind,title,description,price_cents,currency,daily_capacity,cancellation_policy,status,is_demo)
    VALUES (?,?,?,?,?,?,?,?,?, 'published',1)`);
  const insAv = d.prepare("INSERT INTO availability(listing_id,date,capacity_remaining) VALUES (?,?,?)");
  const days: string[] = [];
  for (let i = 1; i <= 60; i++) days.push(new Date(Date.now() + i * 864e5).toISOString().slice(0, 10));
  for (const dest of dests) {
    const items: [string, string, string, number, string][] = [
      ["tour", `${dest.name_en} highlights day tour (sample)`, "Sample listing showing how a guided day tour appears. Price is a placeholder.", 4500, "free_24h"],
      ["hotel", `${dest.name_en} central hotel, per night (sample)`, "Sample hotel listing. Price and rooms are placeholders.", 9000, "free_72h"],
      ["guide", `Private local guide in ${dest.name_en} (sample)`, "Sample half-day private guide.", 6000, "non_refundable"],
    ];
    for (const [kind, title, desc, price, pol] of items) {
      const lid = Number(insL.run(pid, dest.id, kind, title, desc, price, "USD", 8, pol).lastInsertRowid);
      d.prepare("INSERT INTO availability(listing_id,date,capacity_remaining) VALUES " + days.map((day) => `(${lid},'${day}',8)`).join(",")).run();
    }
  }
}
