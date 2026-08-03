export type User = { id: string; email: string; username: string };
export type Group = { id: string; name: string; code: string };
export type Coordinate = { latitude: number; longitude: number };
export type NoteGroup = Coordinate & { count: number; noteId: string; title: string };
export type Note = Coordinate & {
  id: string;
  title: string;
  body: string;
  author: { id: string; username: string };
  groupId: string | null;
  createdAt: string;
};
export type Comment = {
  id: string;
  body: string;
  author: { id: string; username: string };
  createdAt: string;
};
