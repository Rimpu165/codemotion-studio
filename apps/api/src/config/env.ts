import dotenv from "dotenv";
import path from "node:path";
import { z } from "zod";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  MONGODB_URI: z
    .string()
    .min(1, "MONGODB_URI cannot be empty")
    .default("mongodb://127.0.0.1:27017/codemotion_studio"),
  SESSION_COOKIE_NAME: z
    .string()
    .min(1)
    .max(64)
    .regex(/^[a-zA-Z0-9_-]+$/, "SESSION_COOKIE_NAME must be alphanumeric/_/-")
    .default("cm_session"),
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
});

export interface AppConfig {
  nodeEnv: "development" | "test" | "production";
  isProd: boolean;
  port: number;
  logLevel: "fatal" | "error" | "warn" | "info" | "debug" | "trace" | "silent";
  corsOrigins: string[];
  mongodbUri: string;
  sessionCookieName: string;
  sessionTtlDays: number;
}

function loadConfig(): AppConfig {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error("Invalid API environment configuration:", parsed.error.flatten().fieldErrors);
    process.exit(1);
  }

  const data = parsed.data;
  const corsOrigins = data.CORS_ORIGIN.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    nodeEnv: data.NODE_ENV,
    isProd: data.NODE_ENV === "production",
    port: data.PORT,
    logLevel: data.LOG_LEVEL,
    corsOrigins,
    mongodbUri: data.MONGODB_URI,
    sessionCookieName: data.SESSION_COOKIE_NAME,
    sessionTtlDays: data.SESSION_TTL_DAYS,
  };
}

export const config: Readonly<AppConfig> = loadConfig();
