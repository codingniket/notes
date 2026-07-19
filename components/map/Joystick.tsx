// Moves the selected map position in four accessible directions.
"use client";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Joystick({ onMove }: { onMove: (latitudeDelta: number, longitudeDelta: number) => void }) {
  return <div className="grid grid-cols-3 gap-1 rounded-xl border-2 border-foreground bg-[#fffdf1]/95 p-1.5 shadow-paper"><span /><Button aria-label="Move north" size="icon" variant="outline" onClick={() => onMove(1, 0)}><ArrowUp /></Button><span /><Button aria-label="Move west" size="icon" variant="outline" onClick={() => onMove(0, -1)}><ArrowLeft /></Button><span className="grid place-items-center font-mono text-[8px] font-bold">NUDGE</span><Button aria-label="Move east" size="icon" variant="outline" onClick={() => onMove(0, 1)}><ArrowRight /></Button><span /><Button aria-label="Move south" size="icon" variant="outline" onClick={() => onMove(-1, 0)}><ArrowDown /></Button><span /></div>;
}
