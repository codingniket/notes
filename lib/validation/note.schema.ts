// Validates scope-aware note requests and pagination.
import { z } from "zod";

export const scopeSchema = z.discriminatedUnion("scope", [
  z.object({ scope: z.literal("explore") }),
  z.object({ scope: z.literal("group"), groupId: z.string().min(1) })
]);
export const coordinateSchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180)
});
export const createNoteSchema = scopeSchema.and(
  coordinateSchema.extend({ title: z.string().trim().min(1).max(120), body: z.string().trim().min(1).max(5000), allowDuplicate: z.boolean().optional().default(false) })
);
