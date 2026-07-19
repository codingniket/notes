// Wraps content in the shared ruled-paper visual treatment.
import { cn } from "@/lib/utils/cn";

export function PaperPanel({ className, children }: { className?: string; children: React.ReactNode }) {
  return <section className={cn("paper-panel rounded-lg border-2 border-foreground/80 p-5 shadow-paper", className)}>{children}</section>;
}
