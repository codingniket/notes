// Resolves the authenticated user for server pages and API handlers.
import { connectMongo } from "@/lib/db/connectMongo";
import { readSessionCookie } from "@/lib/auth/session";
import { verifySessionToken } from "@/lib/auth/jwt";
import { User } from "@/models/User";
import { AppError } from "@/lib/utils/api";

/** Returns the authenticated public user or throws an authorization error. */
export async function getCurrentUser(request?: Request) {
  const authorization = request?.headers.get("authorization");
  const bearerToken = authorization?.startsWith("Bearer ") ? authorization.slice(7).trim() : undefined;
  const token = bearerToken || await readSessionCookie();
  if (!token) throw new AppError("UNAUTHORIZED", "Sign in to continue", 401);
  try {
    const userId = await verifySessionToken(token);
    await connectMongo();
    const user = (await User.findById(userId).lean()) as any;
    if (!user) throw new Error("Missing user");
    return { id: String(user._id), email: user.email, username: user.username };
  } catch {
    throw new AppError("UNAUTHORIZED", "Your session has expired", 401);
  }
}
