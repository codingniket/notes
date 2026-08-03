// Returns group detail only to a verified member.
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { requireGroupMembership } from "@/lib/features/groups/group.service";
import { apiError } from "@/lib/utils/api";

export async function GET(request: Request, { params }: { params: Promise<{ groupId: string }> }) {
  try { const user = await getCurrentUser(request); const { groupId } = await params; return NextResponse.json({ group: await requireGroupMembership(user.id, groupId) }); }
  catch (error) { return apiError(error); }
}
