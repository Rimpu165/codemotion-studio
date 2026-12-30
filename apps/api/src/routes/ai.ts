import { ENGINE_TYPES, type ApiSuccessResponse, type ScenePlanResponse } from "@codemotion/shared";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { assertOwnership, requireAuth } from "../middleware/auth";
import { ProjectModel } from "../models/Project";
import { PromptLogModel } from "../models/PromptLog";
import { getScenePlanProvider } from "../services/ai/provider";
import { asyncHandler } from "../utils/asyncHandler";
import { NotFoundError, UnauthorizedError } from "../utils/errors";
import { parseObjectId } from "../utils/objectId";

const scenePlanRequestSchema = z.object({
  prompt: z.string().trim().min(3, "Describe your reel idea in at least 3 characters").max(2000),
  mood: z.enum(["romantic", "sad", "dreamy", "cyber", "developer"]).optional(),
  preferredEngine: z.enum(ENGINE_TYPES).optional(),
  durationMs: z.number().int().min(3000).max(30_000).optional(),
  projectId: z.string().optional(),
});

export const aiRouter = Router();
aiRouter.use(requireAuth);

aiRouter.post(
  "/scene-plan",
  asyncHandler(async (req: Request, res: Response<ApiSuccessResponse<ScenePlanResponse>>) => {
    if (!req.auth) throw new UnauthorizedError();
    const input = scenePlanRequestSchema.parse(req.body);

    let verifiedProjectId;
    if (input.projectId) {
      verifiedProjectId = parseObjectId(input.projectId, "project ID");
      const project = await ProjectModel.findById(verifiedProjectId).select("ownerId").lean();
      if (!project) {
        throw new NotFoundError("Project not found");
      }
      assertOwnership(project.ownerId, req.auth.userId);
    }

    const provider = getScenePlanProvider();
    const plan = await provider.plan(input);

    // Record metadata for reproducibility (T-071).
    await PromptLogModel.create({
      ownerId: req.auth.userId,
      projectId: verifiedProjectId,
      prompt: input.prompt,
      mood: input.mood,
      provider: plan.provider,
      model: plan.model,
      schemaVersion: plan.schemaVersion,
      shotCount: plan.shots.length,
      warnings: plan.warnings,
    });

    res.status(200).json({
      success: true,
      requestId: req.requestId,
      data: plan,
    });
  }),
);
