// Provides a cached MongoDB connection that survives Next.js hot reloads.
import mongoose from "mongoose";
import { env } from "@/lib/config/env";

type MongooseCache = { connection: typeof mongoose | null; promise: Promise<typeof mongoose> | null };

const globalWithMongoose = globalThis as typeof globalThis & { mongooseCache?: MongooseCache };
const cache = globalWithMongoose.mongooseCache ?? { connection: null, promise: null };
globalWithMongoose.mongooseCache = cache;

/** Connects to MongoDB and returns the cached Mongoose instance. */
export async function connectMongo(): Promise<typeof mongoose> {
  if (cache.connection) return cache.connection;
  cache.promise ??= mongoose.connect(env.MONGODB_URI, { bufferCommands: false });
  cache.connection = await cache.promise;
  return cache.connection;
}
