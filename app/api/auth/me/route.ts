// Returns the current public user profile.
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { apiError } from "@/lib/utils/api";

export async function GET(request: Request) {
  try { return NextResponse.json({ user: await getCurrentUser(request) }); }
  catch (error) { return apiError(error); }
}
