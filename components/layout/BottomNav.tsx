// Renders a safe-area-aware bottom navigation for map contexts.
"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Map, PlusCircle, UserRound } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { OPEN_NOTE_COMPOSER_EVENT } from "@/lib/utils/ui-events";

export function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const groupMatch = pathname.match(/^\/group\/([^/]+)/);
  const base = groupMatch ? `/group/${groupMatch[1]}` : "/explore";
  const items = [
    { href: base, label: "Map", icon: Map },
    { href: `${base}?compose=1`, label: "Create", icon: PlusCircle },
    { href: "/profile", label: "Profile", icon: UserRound }
  ];
  return <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t-2 border-foreground bg-[#fffdf1]/95 px-2 pt-2 backdrop-blur"><div className="mx-auto flex max-w-xl justify-around">{items.map(({ href, label, icon: Icon }) => { const active = label === "Map" ? pathname === base : pathname === href; const className = cn("flex min-h-12 min-w-16 flex-col items-center justify-center gap-0.5 rounded-lg px-2 text-[11px] font-bold", active && "bg-[#f6e16f]"); if (label === "Create") return <button key={label} type="button" className={className} onClick={() => { if (pathname === base) window.dispatchEvent(new Event(OPEN_NOTE_COMPOSER_EVENT)); else router.push(href); }}><Icon size={20} strokeWidth={2} />{label}</button>; return <Link key={label} href={href} className={className}><Icon size={20} strokeWidth={active ? 2.7 : 2} />{label}</Link>; })}</div></nav>;
}
