import { type DatabaseState } from "@codemotion/shared";
import mongoose from "mongoose";
import { config } from "../config/env";
import { logger } from "../utils/logger";

const STATE_MAP: Record<number, DatabaseState> = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

let listenersAttached = false;

function attachConnectionListeners(): void {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on("connected", () => {
    logger.info("MongoDB connection established");
  });

  mongoose.connection.on("disconnected", () => {
    logger.warn("MongoDB disconnected");
  });

  mongoose.connection.on("error", (err: Error) => {
    logger.error({ err }, "MongoDB connection error");
  });
}

export async function connectDatabase(): Promise<boolean> {
  attachConnectionListeners();

  try {
    await mongoose.connect(config.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    return true;
  } catch (err) {
    logger.error(
      { err, uriHost: redactMongoUri(config.mongodbUri) },
      "Initial MongoDB connection failed; API will report degraded health until DB is reachable",
    );
    return false;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 0) return;
  await mongoose.disconnect();
}

export function getDatabaseStatus(): { state: DatabaseState; connected: boolean } {
  const readyState = mongoose.connection.readyState;
  const state = STATE_MAP[readyState] ?? "disconnected";
  return {
    state,
    connected: readyState === 1,
  };
}

function redactMongoUri(uri: string): string {
  try {
    const parsed = new URL(uri);
    return `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
  } catch {
    return "[invalid-uri]";
  }
}
