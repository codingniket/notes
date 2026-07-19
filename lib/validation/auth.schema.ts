// Shares account form validation between browser and API handlers.
import { z } from "zod";

export const MIN_PASSWORD_LENGTH = 6;

export const registerSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  username: z.string().trim().min(3).max(24),
  password: z.string().min(MIN_PASSWORD_LENGTH, `Use at least ${MIN_PASSWORD_LENGTH} characters`).max(128)
});
export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password")
});
export const renameSchema = z.object({ username: z.string().trim().min(3).max(24) });
