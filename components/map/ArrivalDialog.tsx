// Prompts once when the user enters a note coordinate's configured radius.
"use client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export function ArrivalDialog({ open, title, onDismiss, onOpen }: { open: boolean; title?: string; onDismiss: () => void; onOpen: () => void }) {
  return <Dialog open={open} onOpenChange={(value) => !value && onDismiss()}><DialogContent><p className="font-mono text-[10px] font-bold uppercase tracking-[.2em] text-primary">You are close</p><DialogTitle>A note is waiting here.</DialogTitle><DialogDescription>{title ? `“${title}” and any other notes pinned at this exact spot are now within reach.` : "There are notes at this spot."}</DialogDescription><div className="mt-6 grid grid-cols-2 gap-3"><Button variant="outline" onClick={onDismiss}>Not now</Button><Button onClick={onOpen}>Open notes</Button></div></DialogContent></Dialog>;
}
