import "./globals.css";
import Link from "next/link";
import type { Metadata } from "next";
import { currentUser } from "@/lib/auth";
import { getLang, t } from "@/lib/i18n";
import { getDb } from "@/lib/db";
import { LangToggle, SignOut } from "@/components/Client";

export const metadata: Metadata = { title: "Travora: travel discovery, planning and bookings", description: "Discover destinations, plan itineraries on OpenStreetMap, and request bookings from registered providers.", icons: { icon: "/icon.svg" } };
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = getLang(); const L = t(lang); const user = currentUser();
  const notice = (getDb().prepare("SELECT value FROM settings WHERE key='site_notice'").get() as any)?.value as string | undefined;
  const unread = user ? (getDb().prepare("SELECT COUNT(*) c FROM notifications WHERE user_id=? AND read=0").get(user.id) as any).c : 0;
  return (
    <html lang={lang} dir={lang === "ar" ? "rtl" : "ltr"}>
      <body className="min-h-screen font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-2">Skip to content</a>
        {process.env.DEMO_AUTOSEED === "1" && <div className="bg-sand-500 px-4 py-1.5 text-center text-xs font-semibold text-ink">Public demo: data resets when the server restarts. Listings marked DEMO are sample data, not real offers.</div>}
        {notice && <div className="bg-teal-900 px-4 py-1.5 text-center text-sm text-white">{notice}</div>}
        <header className="border-b border-teal-100 bg-white">
          <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3" aria-label="Main">
            <Link href="/" className="flex items-center gap-2 text-xl font-extrabold text-teal-700"><img src="/icon.svg" alt="" width={28} height={28} />{L.brand}</Link>
            <Link href="/destinations" className="text-sm hover:text-teal-700">{L.destinations}</Link>
            <Link href="/stays" className="text-sm hover:text-teal-700">{L.stays}</Link>
            <Link href="/planner" className="text-sm hover:text-teal-700">{L.planner}</Link>
            <Link href="/assistant" className="text-sm hover:text-teal-700">{L.assistant}</Link>
            <div className="ms-auto flex items-center gap-2">
              <LangToggle lang={lang} />
              {user ? (<>
                {user.role === "admin" && <Link className="btn-ghost" href="/admin">{L.admin}</Link>}
                {user.role === "provider" && <Link className="btn-ghost" href="/provider">{L.provider}</Link>}
                <Link className="btn-ghost" href="/account">{L.account}{unread > 0 && <span className="ms-1 rounded-full bg-sand-500 px-1.5 text-xs">{unread}</span>}</Link>
                <SignOut label={L.signout} /></>) : (<><Link className="btn-ghost" href="/login">{L.signin}</Link><Link className="btn" href="/register">{L.register}</Link></>)}
            </div>
          </nav>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mt-12 border-t border-teal-100 bg-white py-6 text-center text-xs text-slate-600">
          <p>{L.notVerified}</p>
          <p className="mt-1">Map data &copy; <a className="underline" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>. Open source, no paid services.</p>
        </footer>
      <footer style={{textAlign:"center",padding:"14px 16px",fontSize:13,opacity:0.75}}><span dir="rtl" lang="ar">© احمد عصام محمد توفيق حسن</span></footer></body>
    </html>);
}
