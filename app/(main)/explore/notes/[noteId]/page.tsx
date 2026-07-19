// Displays a private note and its flat comments.
import { getCurrentUser } from "@/lib/auth/getCurrentUser";
import { getNote, listComments } from "@/lib/features/notes/note.service";
import { env } from "@/lib/config/env";
import { NoteDetail } from "@/components/notes/NoteDetail";
export default async function ExploreNotePage({ params }: { params: Promise<{ noteId: string }> }) { const user = await getCurrentUser(); const { noteId } = await params; const [note, comments] = await Promise.all([getNote(user.id, noteId), listComments(user.id, noteId, { skip: 0, limit: env.DEFAULT_PAGE_SIZE })]); return <NoteDetail note={JSON.parse(JSON.stringify(note))} initialComments={JSON.parse(JSON.stringify(comments))} backHref="/explore" />; }
