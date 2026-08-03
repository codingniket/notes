// Handles self-service username changes.
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { renameSchema } from "@/lib/validation/auth.schema";
import { renameUser } from "@/lib/features/auth/auth.service";
import { apiError } from "@/lib/utils/api";

export async function PATCH(request: Request) {
  try {
    const current = await getCurrentUser(request);
    const { username } = renameSchema.parse(await request.json());
    return NextResponse.json({ user: await renameUser(current.id, username) });
  } catch (error) { return apiError(error); }
}
