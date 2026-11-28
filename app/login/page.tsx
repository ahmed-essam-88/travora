import { AuthForm } from "@/components/Client";
import Link from "next/link";
export default function Login() { return (<div><h1 className="mb-4 text-center text-3xl font-extrabold">Sign in</h1><AuthForm mode="login" /><p className="mt-4 text-center text-sm">No account? <Link className="underline" href="/register">Create one</Link></p></div>); }
