import { AuthForm } from "@/components/Client";
import Link from "next/link";
export default function Login() { return (<div><h1 className="mb-4 text-center text-3xl font-extrabold">Sign in</h1><AuthForm mode="login" />{process.env.DEMO_AUTOSEED === "1" && <p className="mt-4 rounded border p-3 text-center text-sm">DEMO site (data resets, sample data only). Try: traveler@travora.demo or provider@travora.demo, password TravoraDemo2026</p>}<p className="mt-4 text-center text-sm">No account? <Link className="underline" href="/register">Create one</Link></p></div>); }
