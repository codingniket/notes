// Returns groups visible to the authenticated member.
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { listMyGroups } from "@/lib/features/groups/group.service";
import { apiError } from "@/lib/utils/api";

export async function GET() {
  try { const user = await getCurrentUser(); return NextResponse.json({ groups: await listMyGroups(user.id) }); }
  catch (error) { return apiError(error); }
}
