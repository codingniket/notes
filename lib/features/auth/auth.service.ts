// Implements account registration, authentication, and profile changes.
import bcrypt from "bcrypt";
import { connectMongo } from "@/lib/db/connectMongo";
import { env } from "@/lib/config/env";
import { User } from "@/models/User";
import { AppError } from "@/lib/utils/api";

/** Creates a unique account and returns its public shape. */
export async function registerUser(input: { email: string; username: string; password: string }) {
  await connectMongo();
  const duplicate = await User.findOne({ $or: [{ email: input.email.toLowerCase() }, { username: input.username }] }).lean();
  if (duplicate) throw new AppError("ACCOUNT_EXISTS", "That email or username is already in use", 409);
  const passwordHash = await bcrypt.hash(input.password, env.BCRYPT_SALT_ROUNDS);
  const user = await User.create({ email: input.email, username: input.username, passwordHash });
  return { id: String(user._id), email: user.email, username: user.username };
}

/** Validates account credentials without revealing which field failed. */
export async function loginUser(input: { email: string; password: string }) {
  await connectMongo();
  const user = await User.findOne({ email: input.email.toLowerCase() }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
    throw new AppError("INVALID_CREDENTIALS", "Email or password is incorrect", 401);
  }
  return { id: String(user._id), email: user.email, username: user.username };
}

/** Renames an account while preserving unique usernames. */
export async function renameUser(userId: string, username: string) {
  await connectMongo();
  const exists = await User.exists({ username, _id: { $ne: userId } });
  if (exists) throw new AppError("USERNAME_EXISTS", "That username is already in use", 409);
  const user = (await User.findByIdAndUpdate(userId, { username }, { new: true }).lean()) as any;
  if (!user) throw new AppError("USER_NOT_FOUND", "User not found", 404);
  return { id: String(user._id), email: user.email, username: user.username };
}
