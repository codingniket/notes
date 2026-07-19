// Defines permanent share-code groups.
import { Schema, model, models } from "mongoose";

const groupSchema = new Schema(
  {
    code: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true }
  },
  { timestamps: true, collection: "groups" }
);

export const Group = models.Group ?? model("Group", groupSchema);
