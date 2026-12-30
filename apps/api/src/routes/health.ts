import type { ApiSuccessResponse, HealthCheckData } from "@codemotion/shared";
import { Router, type Request, type Response } from "express";
import { config } from "../config/env";
import { getDatabaseStatus } from "../db/mongo";

const SERVICE_NAME = "codemotion-api";
const SERVICE_VERSION = "0.1.0";

export const healthRouter = Router();

healthRouter.get("/live", (_req: Request, res: Response<ApiSuccessResponse<{ alive: true }>>) => {
  res.status(200).json({
    success: true,
    data: { alive: true },
  });
});

healthRouter.get("/", (req: Request, res: Response<ApiSuccessResponse<HealthCheckData>>) => {
  const database = getDatabaseStatus();
  const status: HealthCheckData["status"] = database.connected ? "ok" : "degraded";
  const httpStatus = database.connected ? 200 : 503;

  res.status(httpStatus).json({
    success: true,
    requestId: req.requestId,
    data: {
      service: SERVICE_NAME,
      status,
      environment: config.nodeEnv,
      version: SERVICE_VERSION,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      database,
    },
  });
});
