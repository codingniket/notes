// Defines location-bound notes in either group or personal scope.
import { Schema, model, models } from "mongoose";

const noteSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    groupId: { type: Schema.Types.ObjectId, ref: "Group", default: null }
  },
  { timestamps: true, collection: "notes" }
);
noteSchema.index({ groupId: 1, latitude: 1, longitude: 1 });
noteSchema.index({ authorId: 1, groupId: 1 });

export const Note = models.Note ?? model("Note", noteSchema);
