// Implements fully isolated personal and group note access.
import { Types } from "mongoose";
import { connectMongo } from "@/lib/db/connectMongo";
import { requireGroupMembership } from "@/lib/features/groups/group.service";
import { AppError } from "@/lib/utils/api";
import { COORDINATE_DECIMAL_PLACES, normalizePosition } from "@/lib/utils/coordinates";
import { Note } from "@/models/Note";
import { Comment } from "@/models/Comment";

type Scope = { scope: "explore" } | { scope: "group"; groupId: string };

function coordinateMatch(coordinate: { latitude: number; longitude: number }) {
  const normalized = normalizePosition(coordinate);
  return {
    $expr: {
      $and: [
        { $eq: [{ $round: ["$latitude", COORDINATE_DECIMAL_PLACES] }, normalized.latitude] },
        { $eq: [{ $round: ["$longitude", COORDINATE_DECIMAL_PLACES] }, normalized.longitude] }
      ]
    }
  };
}

async function scopeFilter(userId: string, scope: Scope) {
  if (scope.scope === "group") {
    await requireGroupMembership(userId, scope.groupId);
    return { groupId: scope.groupId };
  }
  // why: personal notes can only be read by their author and never carry a group identifier.
  return { authorId: userId, groupId: null };
}

async function serializeNote(note: Record<string, any>) {
  const author = note.authorId && typeof note.authorId === "object" && "username" in note.authorId ? note.authorId : null;
  return { id: String(note._id), title: note.title, body: note.body, latitude: note.latitude, longitude: note.longitude, author: author ? { id: String(author._id), username: author.username } : { id: String(note.authorId), username: "Unknown" }, groupId: note.groupId ? String(note.groupId) : null, createdAt: note.createdAt };
}

/** Lists notes at an optional exact coordinate inside an authorized scope. */
export async function listNotes(userId: string, scope: Scope, pagination: { skip: number; limit: number }, coordinate?: { latitude: number; longitude: number }) {
  await connectMongo();
  const filter = { ...(await scopeFilter(userId, scope)), ...(coordinate ? coordinateMatch(coordinate) : {}) };
  const notes = await Note.find(filter).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit).populate("authorId", "username").lean();
  return Promise.all(notes.map((note) => serializeNote(note)));
}

/** Groups every visible note by its exact persisted coordinate pair. */
export async function listGroupedNotes(userId: string, scope: Scope) {
  await connectMongo();
  const filter = await scopeFilter(userId, scope);
  return Note.aggregate([
    { $match: Object.fromEntries(Object.entries(filter).map(([key, value]) => [key, typeof value === "string" ? new Types.ObjectId(value) : value])) },
    { $sort: { createdAt: -1 } },
    { $group: { _id: { latitude: { $round: ["$latitude", COORDINATE_DECIMAL_PLACES] }, longitude: { $round: ["$longitude", COORDINATE_DECIMAL_PLACES] } }, count: { $sum: 1 }, noteId: { $first: "$_id" }, title: { $first: "$title" } } },
    { $project: { _id: 0, latitude: "$_id.latitude", longitude: "$_id.longitude", count: 1, noteId: { $toString: "$noteId" }, title: 1 } }
  ]);
}

/** Creates a note unless its exact coordinate already contains notes in scope. */
export async function createNote(userId: string, input: Scope & { title: string; body: string; latitude: number; longitude: number; allowDuplicate?: boolean }) {
  await connectMongo();
  const filter = await scopeFilter(userId, input);
  const coordinate = normalizePosition(input);
  const existing = (await Note.findOne({ ...filter, ...coordinateMatch(coordinate) }).lean()) as any;
  if (existing && !input.allowDuplicate) throw new AppError("COORDINATE_OCCUPIED", String(existing._id), 409);
  const note = await Note.create({ title: input.title, body: input.body, ...coordinate, authorId: userId, groupId: input.scope === "group" ? input.groupId : null });
  return serializeNote(await note.populate("authorId", "username").then((value: any) => value.toObject()));
}

/** Returns an authorized note detail. */
export async function getNote(userId: string, noteId: string) {
  await connectMongo();
  const note = (await Note.findById(noteId).populate("authorId", "username").lean()) as any;
  if (!note) throw new AppError("NOTE_NOT_FOUND", "Note not found", 404);
  if (note.groupId) await requireGroupMembership(userId, String(note.groupId));
  else if (String((note.authorId as any)._id ?? note.authorId) !== userId) throw new AppError("FORBIDDEN", "This note is private", 403);
  return serializeNote(note);
}

/** Lists flat comments for an authorized note, newest first. */
export async function listComments(userId: string, noteId: string, pagination: { skip: number; limit: number }) {
  await getNote(userId, noteId);
  const comments = await Comment.find({ noteId }).sort({ createdAt: -1 }).skip(pagination.skip).limit(pagination.limit).populate("authorId", "username").lean();
  return comments.map((comment: any) => ({ id: String(comment._id), body: comment.body, author: { id: String(comment.authorId._id), username: comment.authorId.username }, createdAt: comment.createdAt }));
}

/** Adds a trimmed flat comment to an authorized note. */
export async function addComment(userId: string, noteId: string, body: string) {
  await getNote(userId, noteId);
  const comment = await Comment.create({ noteId, authorId: userId, body });
  const populated = await comment.populate("authorId", "username");
  return { id: String(populated._id), body: populated.body, author: { id: String((populated.authorId as any)._id), username: (populated.authorId as any).username }, createdAt: populated.createdAt };
}
