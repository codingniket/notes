// Reads and mutates the secure authentication cookie.
import { cookies } from "next/headers";
import { env } from "@/lib/config/env";

/** Stores the signed session token in an httpOnly cookie. */
export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(env.SESSION_COOKIE_NAME, token, { httpOnly: true, secure: env.NODE_ENV === "production", sameSite: "lax", path: "/" });
}

/** Reads the current raw session token, if present. */
export async function readSessionCookie() {
  return (await cookies()).get(env.SESSION_COOKIE_NAME)?.value;
}

/** Clears the current session cookie without deleting account data. */
export async function clearSessionCookie() {
  (await cookies()).set(env.SESSION_COOKIE_NAME, "", { httpOnly: true, expires: new Date(0), path: "/" });
}
