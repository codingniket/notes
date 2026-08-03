// Parses scope-aware note list and creation requests.
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { coordinateSchema, createNoteSchema, scopeSchema } from "@/lib/validation/note.schema";
import { createNote, listNotes } from "@/lib/features/notes/note.service";
import { getPagination } from "@/lib/utils/pagination";
import { apiError } from "@/lib/utils/api";

export async function GET(request: Request) {
  try {
    const user = await getCurrentUser(request); const url = new URL(request.url);
    const scope = scopeSchema.parse({ scope: url.searchParams.get("scope"), groupId: url.searchParams.get("groupId") ?? undefined });
    const hasCoordinate = url.searchParams.has("latitude") && url.searchParams.has("longitude");
    const coordinate = hasCoordinate ? coordinateSchema.parse({ latitude: url.searchParams.get("latitude"), longitude: url.searchParams.get("longitude") }) : undefined;
    return NextResponse.json({ notes: await listNotes(user.id, scope, getPagination(url), coordinate) });
  } catch (error) { return apiError(error); }
}
export async function POST(request: Request) {
  try { const user = await getCurrentUser(request); const input = createNoteSchema.parse(await request.json()); return NextResponse.json({ note: await createNote(user.id, input) }, { status: 201 }); }
  catch (error) { return apiError(error); }
}
