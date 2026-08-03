// Handles account registration and session creation.
import { NextResponse } from "next/server";
import { registerSchema } from "@/lib/validation/auth.schema";
import { registerUser } from "@/lib/features/auth/auth.service";
import { signSessionToken } from "@/lib/auth/jwt";
import { setSessionCookie } from "@/lib/auth/session";
import { apiError } from "@/lib/utils/api";

export async function POST(request: Request) {
  try {
    const user = await registerUser(registerSchema.parse(await request.json()));
    const token = await signSessionToken(user.id);
    await setSessionCookie(token);
    const mobile = request.headers.get("x-client-platform") === "mobile";
    return NextResponse.json({ user, ...(mobile ? { token } : {}) }, { status: 201 });
  } catch (error) { return apiError(error); }
}
