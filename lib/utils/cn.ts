// Combines conditional Tailwind class names without conflicts.
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merges class name values into a normalized string. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
