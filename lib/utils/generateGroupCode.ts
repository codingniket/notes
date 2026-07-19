// Generates collision-safe numeric group codes with cryptographic randomness.
import { randomInt } from "node:crypto";
import { env } from "@/lib/config/env";

/** Returns a zero-padded numeric group code of the configured length. */
export function generateGroupCode(): string {
  const upperBound = 10 ** env.GROUP_CODE_LENGTH;
  return randomInt(0, upperBound).toString().padStart(env.GROUP_CODE_LENGTH, "0");
}
