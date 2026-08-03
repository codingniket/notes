// Parses authorized flat comment reads and writes.
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { commentSchema } from "@/lib/validation/comment.schema";
import { addComment, listComments } from "@/lib/features/notes/note.service";
import { getPagination } from "@/lib/utils/pagination";
import { apiError } from "@/lib/utils/api";

export async function GET(request: Request, { params }: { params: Promise<{ noteId: string }> }) {
  try { const user = await getCurrentUser(request); const { noteId } = await params; return NextResponse.json({ comments: await listComments(user.id, noteId, getPagination(new URL(request.url))) }); }
  catch (error) { return apiError(error); }
}
export async function POST(request: Request, { params }: { params: Promise<{ noteId: string }> }) {
  try { const user = await getCurrentUser(request); const { noteId } = await params; const { body } = commentSchema.parse(await request.json()); return NextResponse.json({ comment: await addComment(user.id, noteId, body) }, { status: 201 }); }
  catch (error) { return apiError(error); }
}
