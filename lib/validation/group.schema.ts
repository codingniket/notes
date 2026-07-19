// Validates create-group and join-group inputs.
import { z } from "zod";

export const createGroupSchema = z.object({ name: z.string().trim().min(1).max(60) });
export const joinGroupSchema = z.object({ code: z.string().trim().regex(/^\d+$/, "Use digits only") });
