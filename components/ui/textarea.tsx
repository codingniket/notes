// Provides the shared multiline text input.
import * as React from "react";
import { cn } from "@/lib/utils/cn";

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => <textarea ref={ref} className={cn("flex min-h-32 w-full resize-y rounded-lg border-2 border-foreground/30 bg-white px-4 py-3 text-base outline-none placeholder:text-foreground/45 focus:border-accent focus:ring-2 focus:ring-accent/20", className)} {...props} />);
Textarea.displayName = "Textarea";
