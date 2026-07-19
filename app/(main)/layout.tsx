// Adds shared bottom navigation and content clearance to authenticated pages.
import { BottomNav } from "@/components/layout/BottomNav";
export default function MainLayout({ children }: { children: React.ReactNode }) { return <><div className="pb-24">{children}</div><BottomNav /></>; }
