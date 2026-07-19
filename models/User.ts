// Defines the persisted user account model.
import { Schema, model, models } from "mongoose";

const userSchema = new Schema(
  {
    username: { type: String, required: true, trim: true, unique: true, minlength: 3, maxlength: 24 },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    passwordHash: { type: String, required: true, select: false }
  },
  { timestamps: true, collection: "users" }
);

export const User = models.User ?? model("User", userSchema);
