// Defines flat comments attached directly to notes.
import { Schema, model, models } from "mongoose";

const commentSchema = new Schema(
  {
    noteId: { type: Schema.Types.ObjectId, ref: "Note", required: true },
    authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    body: { type: String, required: true, trim: true }
  },
  { timestamps: true, collection: "comments" }
);
commentSchema.index({ noteId: 1, createdAt: -1 });

export const Comment = models.Comment ?? model("Comment", commentSchema);
