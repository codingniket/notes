// Defines serializable UI data shapes shared by map and note components.
export type MapConfig = { apiKey: string; style: string; initialZoom: number; joystickStepMeters: number; arrivalRadiusMeters: number };
export type NoteGroup = { latitude: number; longitude: number; count: number; noteId: string; title: string };
export type NoteView = { id: string; title: string; body: string; latitude: number; longitude: number; author: { id: string; username: string }; groupId: string | null; createdAt: string };
export type CommentView = { id: string; body: string; author: { id: string; username: string }; createdAt: string };
