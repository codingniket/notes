// Parses group creation requests and delegates persistence.
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { createGroupSchema } from "@/lib/validation/group.schema";
import { createGroup } from "@/lib/features/groups/group.service";
import { apiError } from "@/lib/utils/api";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser(request);
    const { name } = createGroupSchema.parse(await request.json());
    return NextResponse.json({ group: await createGroup(user.id, name) }, { status: 201 });
  } catch (error) { return apiError(error); }
}
