// Manages username changes and explicit session logout.
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PaperPanel } from "@/components/layout/PaperPanel";

export function ProfileForm({ user }: { user: { username: string; email: string } }) {
  const router = useRouter(); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  async function rename(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); setError(""); const username = String(new FormData(event.currentTarget).get("username")); const response = await fetch("/api/users/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username }) }); const result = await response.json(); if (!response.ok) return setError(result.error?.message ?? "Name not changed"); setMessage("Name saved"); router.refresh(); }
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); router.push("/login"); router.refresh(); }
  return <main className="mx-auto max-w-xl px-4 py-8"><p className="font-mono text-[10px] font-bold uppercase tracking-[.2em] text-accent">Account card</p><h1 className="mt-1 font-display text-4xl font-bold">Your profile</h1><PaperPanel className="mt-6 p-6"><div className="mb-6 grid size-20 place-items-center rotate-[-3deg] bg-[#f6e16f] font-display text-4xl font-bold shadow-paper">{user.username.slice(0, 1).toUpperCase()}</div><form onSubmit={rename} className="space-y-4"><label className="block"><span className="mb-1 block text-sm font-bold">Username</span><Input name="username" defaultValue={user.username} minLength={3} maxLength={24} required /></label><label className="block"><span className="mb-1 block text-sm font-bold">Email</span><Input value={user.email} disabled /></label>{message && <p className="text-sm font-bold text-accent">{message}</p>}{error && <p className="text-sm font-bold text-primary">{error}</p>}<Button className="w-full"><Save size={18} />Save name</Button></form></PaperPanel><Button variant="outline" className="mt-5 w-full text-primary" onClick={logout}><LogOut size={18} />Sign out</Button></main>;
}
