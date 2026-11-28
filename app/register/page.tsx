import { AuthForm } from "@/components/Client";
import Link from "next/link";
export default function Register() { return (<div><h1 className="mb-4 text-center text-3xl font-extrabold">Create account</h1><AuthForm mode="register" /><p className="mt-4 text-center text-sm">Already registered? <Link className="underline" href="/login">Sign in</Link></p></div>); }
