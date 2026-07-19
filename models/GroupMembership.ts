// Defines indexed user membership in groups.
import { Schema, model, models } from "mongoose";

const membershipSchema = new Schema(
  {
    groupId: { type: Schema.Types.ObjectId, ref: "Group", required: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    joinedAt: { type: Date, default: Date.now }
  },
  { collection: "groupmemberships" }
);
membershipSchema.index({ groupId: 1, userId: 1 }, { unique: true });
membershipSchema.index({ userId: 1 });

export const GroupMembership = models.GroupMembership ?? model("GroupMembership", membershipSchema);
