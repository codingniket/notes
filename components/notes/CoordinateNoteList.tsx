// Lists every note at one exact coordinate and offers deliberate stacking.
"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { NoteView } from "@/types/app";

export function CoordinateNoteList({ open, onOpenChange, scope, groupId, latitude, longitude, noteHref, onAddAnother }: { open: boolean; onOpenChange: (open: boolean) => void; scope: "group" | "explore"; groupId?: string; latitude: number; longitude: number; noteHref: (noteId: string) => string; onAddAnother: () => void }) {
  const [notes, setNotes] = useState<NoteView[]>([]); const [error, setError] = useState("");
  useEffect(() => { if (!open) return; const query = new URLSearchParams({ scope, ...(groupId ? { groupId } : {}), latitude: String(latitude), longitude: String(longitude) }); fetch(`/api/notes?${query}`).then(async (response) => ({ response, result: await response.json() })).then(({ response, result }) => { if (response.ok) setNotes(result.notes); else setError(result.error?.message ?? "Notes could not be loaded"); }); }, [open, scope, groupId, latitude, longitude]);
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="bg-[#fffdf1]"><p className="font-mono text-[10px] font-bold uppercase tracking-[.2em] text-accent">Notes at this pin</p><DialogTitle>{notes.length} {notes.length === 1 ? "note" : "notes"} waiting</DialogTitle><DialogDescription className="flex items-center gap-1 font-mono"><MapPin size={14} />{latitude.toFixed(6)}, {longitude.toFixed(6)}</DialogDescription>{error && <p className="mt-4 text-sm font-bold text-primary">{error}</p>}<div className="mt-5 max-h-[48dvh] space-y-3 overflow-y-auto pr-1">{notes.map((note) => <Link key={note.id} href={noteHref(note.id)} className="block rounded-lg border-2 border-foreground/30 bg-white p-4"><div className="flex items-center justify-between gap-2"><h3 className="font-display text-xl font-bold">{note.title}</h3><span aria-hidden>→</span></div><p className="mt-1 text-sm leading-6 text-foreground/65">{note.body.length > 90 ? `${note.body.slice(0, 90)}...` : note.body}</p><p className="mt-2 font-mono text-[10px] text-foreground/45">@{note.author.username} · {new Date(note.createdAt).toLocaleString()}</p></Link>)}</div><Button variant="outline" className="mt-4 w-full" onClick={onAddAnother}><Plus size={18} />Add another note here</Button></DialogContent></Dialog>;
}
