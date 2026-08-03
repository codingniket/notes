// Returns one authorized note detail.
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { getNote } from "@/lib/features/notes/note.service";
import { apiError } from "@/lib/utils/api";

export async function GET(request: Request, { params }: { params: Promise<{ noteId: string }> }) {
  try { const user = await getCurrentUser(request); const { noteId } = await params; return NextResponse.json({ note: await getNote(user.id, noteId) }); }
  catch (error) { return apiError(error); }
}
