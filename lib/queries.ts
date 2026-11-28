import { getDb } from "./db";
import type { Lang } from "./i18n";
export const pick = (lang: Lang, en: string, ar: string) => (lang === "ar" ? ar : en);
export const MONTHS_EN = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
export const MONTHS_AR = ["يناير","فبراير","مارس","أبريل","مايو","يونيو","يوليو","أغسطس","سبتمبر","أكتوبر","نوفمبر","ديسمبر"];
export const monthList = (csv: string, lang: Lang) => csv.split(",").map((m) => (lang === "ar" ? MONTHS_AR : MONTHS_EN)[Number(m) - 1]).join(lang === "ar" ? "، " : ", ");
export function ratingFor(where: "destination_id" | "listing_id", id: number) {
  return getDb().prepare(`SELECT ROUND(AVG(rating),1) avg, COUNT(*) n FROM reviews WHERE ${where}=? AND status='visible'`).get(id) as { avg: number | null; n: number };
}
