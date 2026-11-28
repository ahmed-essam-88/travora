import { getDb } from "@/lib/db";
import { getLang } from "@/lib/i18n";
import { currentUser } from "@/lib/auth";
import Planner from "./Planner";
export default function Page({ searchParams }: { searchParams: { d?: string } }) {
  const db = getDb(); const lang = getLang();
  const dests = db.prepare("SELECT id,slug,name_en,name_ar,lat,lon FROM destinations ORDER BY name_en").all() as any[];
  const atts = db.prepare("SELECT id,destination_id,name_en,name_ar,kind,lat,lon,visit_hours FROM attractions").all() as any[];
  return <Planner dests={dests} atts={atts} initial={searchParams.d} lang={lang} signedIn={!!currentUser()} />;
}
