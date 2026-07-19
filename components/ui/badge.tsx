// Provides compact status and count labels.
import * as React from "react";
import { cn } from "@/lib/utils/cn";

export function Badge({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) { return <span className={cn("inline-flex min-h-6 items-center rounded-full border border-foreground bg-white px-2 font-mono text-[11px] font-bold", className)} {...props} />; }
