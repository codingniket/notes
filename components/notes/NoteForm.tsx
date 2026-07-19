// Creates a note at the current selection with inline conflict handling.
"use client";
import { useState } from "react";
import { MapPin, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export function NoteForm({ open, onOpenChange, scope, groupId, latitude, longitude, allowDuplicate = false, onCreated, onConflict }: { open: boolean; onOpenChange: (open: boolean) => void; scope: "group" | "explore"; groupId?: string; latitude: number; longitude: number; allowDuplicate?: boolean; onCreated: () => void; onConflict: (noteId: string) => void }) {
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  async function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); const form = event.currentTarget; setLoading(true); setError(""); const data = Object.fromEntries(new FormData(form)); const response = await fetch("/api/notes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data, scope, groupId, latitude, longitude, allowDuplicate }) }); const result = await response.json(); setLoading(false); if (!response.ok) { if (result.error?.code === "COORDINATE_OCCUPIED") return onConflict(result.error.message); return setError(result.error?.message ?? "Could not leave the note"); } form.reset(); onCreated(); onOpenChange(false); }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="bg-[#fffdf1]"><p className="font-mono text-[10px] font-bold uppercase tracking-[.2em] text-accent">New location note</p><DialogTitle>Leave it right here.</DialogTitle><DialogDescription className="flex items-center gap-2 font-mono"><MapPin size={15} />{latitude.toFixed(5)}, {longitude.toFixed(5)}</DialogDescription><form className="mt-5 space-y-4" onSubmit={submit}><label className="block"><span className="mb-1 block text-sm font-bold">Title</span><Input name="title" maxLength={120} placeholder="The blue gate" required /></label><label className="block"><span className="mb-1 block text-sm font-bold">Note</span><Textarea name="body" maxLength={5000} placeholder="What should someone know when they get here?" required /></label>{error && <p role="alert" className="text-sm font-bold text-primary">{error}</p>}<Button className="w-full" disabled={loading}><Send size={17} />{loading ? "Pinning…" : "Pin note"}</Button></form></DialogContent></Dialog>;
}
