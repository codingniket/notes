// Validates and exposes all application configuration from one typed module.
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("7d"),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(8).max(15).default(12),
  SESSION_COOKIE_NAME: z.string().min(1).default("fysn_session"),
  GROUP_CODE_LENGTH: z.coerce.number().int().positive().default(6),
  GROUP_CODE_MAX_GENERATION_ATTEMPTS: z.coerce.number().int().positive().default(5),
  DEFAULT_PAGE_SIZE: z.coerce.number().int().positive().default(20),
  MAX_PAGE_SIZE: z.coerce.number().int().positive().default(50),
  NEXT_PUBLIC_MAPTILER_API_KEY: z.string().min(1),
  NEXT_PUBLIC_MAPTILER_STYLE: z.string().min(1).default("streets-v2"),
  MAP_INITIAL_ZOOM: z.coerce.number().positive().default(15),
  MAP_JOYSTICK_STEP_METERS: z.coerce.number().positive().default(5),
  NOTE_ARRIVAL_RADIUS_METERS: z.coerce.number().positive().default(80)
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(`Invalid environment configuration: ${parsed.error.message}`);
}

export const env = parsed.data;

export const publicMapConfig = {
  apiKey: env.NEXT_PUBLIC_MAPTILER_API_KEY,
  style: env.NEXT_PUBLIC_MAPTILER_STYLE,
  initialZoom: env.MAP_INITIAL_ZOOM,
  joystickStepMeters: env.MAP_JOYSTICK_STEP_METERS,
  arrivalRadiusMeters: env.NOTE_ARRIVAL_RADIUS_METERS
};
