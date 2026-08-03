// Parses group-code joins and delegates idempotent membership creation.
import { NextResponse } from "next/server";
import { env } from "@/lib/config/env";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { joinGroupSchema } from "@/lib/validation/group.schema";
import { joinGroup } from "@/lib/features/groups/group.service";
import { AppError, apiError } from "@/lib/utils/api";

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser(request);
    const { code } = joinGroupSchema.parse(await request.json());
    if (code.length !== env.GROUP_CODE_LENGTH) throw new AppError("INVALID_CODE", `Enter the ${env.GROUP_CODE_LENGTH}-digit code`, 400);
    return NextResponse.json({ group: await joinGroup(user.id, code) });
  } catch (error) { return apiError(error); }
}
