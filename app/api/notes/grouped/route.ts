// Returns authorized marker summaries grouped by exact coordinate.
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { scopeSchema } from "@/lib/validation/note.schema";
import { listGroupedNotes } from "@/lib/features/notes/note.service";
import { apiError } from "@/lib/utils/api";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };

export async function GET(request: Request) {
  try { const user = await getCurrentUser(request); const url = new URL(request.url); const scope = scopeSchema.parse({ scope: url.searchParams.get("scope"), groupId: url.searchParams.get("groupId") ?? undefined }); return NextResponse.json({ groups: await listGroupedNotes(user.id, scope) }, { headers: NO_STORE_HEADERS }); }
  catch (error) { return apiError(error); }
}
