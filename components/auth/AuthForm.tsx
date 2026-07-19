// Renders shared sign-in and registration forms with inline errors.
"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, AtSign, LockKeyhole, MapPin, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MIN_PASSWORD_LENGTH } from "@/lib/validation/auth.schema";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const registering = mode === "register";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setLoading(true); setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    const response = await fetch(`/api/auth/${mode}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    const result = await response.json(); setLoading(false);
    if (!response.ok) return setError(result.error?.message ?? "Could not continue");
    router.push("/landing"); router.refresh();
  }

  return <main className="grid min-h-dvh place-items-center px-4 py-10"><div className="w-full max-w-md"><div className="mb-6 flex items-center gap-3"><span className="grid size-12 rotate-[-4deg] place-items-center rounded-sm bg-[#f6e16f] shadow-paper"><MapPin /></span><div><p className="font-mono text-[10px] font-bold uppercase tracking-[.22em] text-accent">Field notes, found</p><h1 className="font-display text-3xl font-bold">Find Your Sticky Note</h1></div></div><section className="torn-edge bg-[#fffdf1] px-6 py-8 shadow-[5px_6px_0_hsl(var(--foreground)/.18)]"><p className="font-mono text-xs font-bold uppercase tracking-widest text-primary">{registering ? "Start a new trail" : "Return to your trails"}</p><h2 className="mt-2 font-display text-4xl font-bold">{registering ? "Make your mark." : "Welcome back."}</h2><p className="mt-2 text-sm leading-6 text-foreground/65">{registering ? "Create an account to leave location-bound notes for yourself or your people." : "Your groups, places, and notes are waiting."}</p><form onSubmit={submit} className="mt-6 space-y-4">{registering && <label className="block"><span className="mb-1.5 flex items-center gap-2 text-sm font-bold"><UserRound size={16} /> Username</span><Input name="username" autoComplete="username" required minLength={3} maxLength={24} /></label>}<label className="block"><span className="mb-1.5 flex items-center gap-2 text-sm font-bold"><AtSign size={16} /> Email</span><Input name="email" type="email" autoComplete="email" required /></label><label className="block"><span className="mb-1.5 flex items-center gap-2 text-sm font-bold"><LockKeyhole size={16} /> Password</span><Input name="password" type="password" autoComplete={registering ? "new-password" : "current-password"} required minLength={registering ? MIN_PASSWORD_LENGTH : 1} /></label>{error && <p role="alert" className="rounded-lg border border-primary bg-primary/10 p-3 text-sm font-bold text-primary">{error}</p>}<Button className="w-full" disabled={loading}>{loading ? "Checking…" : registering ? "Create account" : "Sign in"}<ArrowRight size={18} /></Button></form><p className="mt-6 text-center text-sm text-foreground/65">{registering ? "Already have an account?" : "New around here?"} <Link className="font-bold text-accent underline decoration-2 underline-offset-4" href={registering ? "/login" : "/register"}>{registering ? "Sign in" : "Create account"}</Link></p></section></div></main>;
}
