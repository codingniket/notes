// Signs and verifies compact session JWTs with jose.
import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/config/env";

const secret = new TextEncoder().encode(env.JWT_SECRET);

/** Signs a session token for a user identifier. */
export async function signSessionToken(userId: string) {
  return new SignJWT({ sub: userId }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(env.JWT_EXPIRES_IN).sign(secret);
}

/** Verifies a session token and returns its user identifier. */
export async function verifySessionToken(token: string) {
  const { payload } = await jwtVerify(token, secret);
  if (!payload.sub) throw new Error("Session token has no subject");
  return payload.sub;
}
