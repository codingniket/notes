// Provides the shared shadcn-style button primitive.
import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

const buttonVariants = cva("inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border-2 border-transparent px-5 text-sm font-bold transition active:translate-y-px disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2", {
  variants: { variant: { default: "bg-primary text-white shadow-[2px_3px_0_hsl(var(--foreground))] hover:brightness-95", outline: "border-foreground bg-card text-foreground shadow-[2px_3px_0_hsl(var(--foreground)/.15)]", ghost: "text-foreground hover:bg-muted", teal: "bg-accent text-white shadow-[2px_3px_0_hsl(var(--foreground))]" }, size: { default: "min-h-[52px]", icon: "size-11 p-0", sm: "min-h-11 px-3" } },
  defaultVariants: { variant: "default", size: "default" }
});

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> { asChild?: boolean }

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild, ...props }, ref) => {
  const Component = asChild ? Slot : "button";
  return <Component ref={ref} className={cn(buttonVariants({ variant, size, className }))} {...props} />;
});
Button.displayName = "Button";
