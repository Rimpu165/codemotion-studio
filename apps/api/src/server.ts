import http from "node:http";
import { createApp } from "./app";
import { config } from "./config/env";
import { connectDatabase, disconnectDatabase } from "./db/mongo";
import { logger } from "./utils/logger";

async function bootstrap(): Promise<void> {
  const app = createApp();
  const server = http.createServer(app);

  // Start listening immediately so liveness probes succeed even while MongoDB is reconnecting.
  // Readiness (/api/health) accurately reports 503 degraded until the DB connects.
  server.listen(config.port, () => {
    logger.info(
      { port: config.port, env: config.nodeEnv, corsOrigins: config.corsOrigins },
      "CodeMotion Studio API listening",
    );
  });

  void connectDatabase();

  const shutdown = (signal: NodeJS.Signals): void => {
    logger.info({ signal }, "Graceful shutdown initiated");

    const forceTimer = setTimeout(() => {
      logger.error("Forced shutdown after timeout");
      process.exit(1);
    }, 10_000);
    forceTimer.unref();

    server.close(async (closeErr) => {
      if (closeErr) {
        logger.error({ err: closeErr }, "Error while closing HTTP server");
      }

      try {
        await disconnectDatabase();
        logger.info("Graceful shutdown complete");
        process.exit(closeErr ? 1 : 0);
      } catch (dbErr) {
        logger.error({ err: dbErr }, "Error while disconnecting database");
        process.exit(1);
      }
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

bootstrap().catch((err) => {
  logger.fatal({ err }, "Fatal error during API bootstrap");
  process.exit(1);
});
