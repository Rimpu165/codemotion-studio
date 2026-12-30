import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { config } from "./config/env";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { createRateLimiter } from "./middleware/rateLimit";
import { requestIdMiddleware } from "./middleware/requestId";
import { aiRouter } from "./routes/ai";
import { assetsRouter } from "./routes/assets";
import { authRouter } from "./routes/auth";
import { healthRouter } from "./routes/health";
import { projectsRouter } from "./routes/projects";
import { rendersRouter } from "./routes/renders";
import { scenesRouter } from "./routes/scenes";
import { logger } from "./utils/logger";

export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(requestIdMiddleware);
  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigins,
      credentials: true,
    }),
  );
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => (req as express.Request).requestId ?? "",
      customLogLevel: (_req, res, err) => {
        if (err || res.statusCode >= 500) return "error";
        if (res.statusCode >= 400) return "warn";
        return "info";
      },
    }),
  );

  // Keep payload limit tight for JSON endpoints; media uploads go via S3 signed URLs (M16).
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: false, limit: "1mb" }));

  app.use("/api/health", healthRouter);
  app.use(
    "/api/auth",
    createRateLimiter({ name: "auth", windowMs: 60_000, maxRequests: 60 }),
    authRouter,
  );
  app.use("/api/projects", projectsRouter);
  app.use("/api/scenes", scenesRouter);
  app.use(
    "/api/ai",
    createRateLimiter({ name: "ai-planner", windowMs: 60_000, maxRequests: 30 }),
    aiRouter,
  );
  app.use("/api/assets", assetsRouter);
  app.use("/api", rendersRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
