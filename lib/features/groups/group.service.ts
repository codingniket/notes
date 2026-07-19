// Implements permanent group creation, membership, and access control.
import { connectMongo } from "@/lib/db/connectMongo";
import { env } from "@/lib/config/env";
import { generateGroupCode } from "@/lib/utils/generateGroupCode";
import { AppError } from "@/lib/utils/api";
import { Group } from "@/models/Group";
import { GroupMembership } from "@/models/GroupMembership";

function serializeGroup(group: { _id: unknown; name: string; code: string; ownerId: unknown; createdAt?: Date }) {
  return { id: String(group._id), name: group.name, code: group.code, ownerId: String(group.ownerId), createdAt: group.createdAt };
}

/** Creates a group and owner membership with bounded collision retries. */
export async function createGroup(userId: string, name: string) {
  await connectMongo();
  for (let attempt = 0; attempt < env.GROUP_CODE_MAX_GENERATION_ATTEMPTS; attempt += 1) {
    try {
      // why: inserting against the unique index closes the race left by a preflight lookup.
      const group = await Group.create({ code: generateGroupCode(), name, ownerId: userId });
      await GroupMembership.create({ groupId: group._id, userId });
      return serializeGroup(group);
    } catch (error: unknown) {
      if (!(typeof error === "object" && error && "code" in error && error.code === 11000)) throw error;
    }
  }
  throw new AppError("CODE_GENERATION_FAILED", "Could not create a unique group code. Try again.", 503);
}

/** Joins a group by permanent code, returning success idempotently. */
export async function joinGroup(userId: string, code: string) {
  await connectMongo();
  const group = await Group.findOne({ code });
  if (!group) throw new AppError("GROUP_NOT_FOUND", "No group uses that code", 404);
  await GroupMembership.updateOne({ groupId: group._id, userId }, { $setOnInsert: { joinedAt: new Date() } }, { upsert: true });
  return serializeGroup(group);
}

/** Returns all groups the current user belongs to, newest membership first. */
export async function listMyGroups(userId: string) {
  await connectMongo();
  const memberships = await GroupMembership.find({ userId }).sort({ joinedAt: -1 }).populate("groupId").lean();
  return memberships.filter((item) => item.groupId).map((item) => serializeGroup(item.groupId as never));
}

/** Enforces group membership and returns the group. */
export async function requireGroupMembership(userId: string, groupId: string) {
  await connectMongo();
  const membership = await GroupMembership.findOne({ userId, groupId }).lean();
  if (!membership) throw new AppError("FORBIDDEN", "You are not a member of this group", 403);
  const group = (await Group.findById(groupId).lean()) as any;
  if (!group) throw new AppError("GROUP_NOT_FOUND", "Group not found", 404);
  return serializeGroup(group);
}
