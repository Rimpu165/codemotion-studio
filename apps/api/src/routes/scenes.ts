import { ENGINE_TYPES, type ApiSuccessResponse, type Scene } from "@codemotion/shared";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { assertOwnership, requireAuth } from "../middleware/auth";
import { ProjectModel } from "../models/Project";
import { SceneModel, toPublicScene } from "../models/Scene";
import { sceneSpecBaseSchema } from "./projects";
import { normalizeSceneOrder, recalculateProjectDuration } from "../services/projectDuration";
import { asyncHandler } from "../utils/asyncHandler";
import { NotFoundError, UnauthorizedError } from "../utils/errors";
import { parseObjectId } from "../utils/objectId";

const updateSceneSchema = z.object({
  engineType: z.enum(ENGINE_TYPES).optional(),
  durationMs: z.number().int().min(100).max(120_000).optional(),
  sceneSpec: sceneSpecBaseSchema.optional(),
  codeSnapshot: z.string().max(100_000).optional(),
});

async function loadOwnedScene(sceneIdParam: string | undefined, userId: string) {
  const sceneId = parseObjectId(sceneIdParam, "scene ID");
  const scene = await SceneModel.findById(sceneId);
  if (!scene) {
    throw new NotFoundError("Scene not found");
  }

  const project = await ProjectModel.findById(scene.projectId).select("ownerId").lean();
  if (!project) {
    throw new NotFoundError("Parent project not found");
  }

  assertOwnership(project.ownerId, userId);
  return scene;
}

export const scenesRouter = Router();
scenesRouter.use(requireAuth);

scenesRouter.patch(
  "/:id",
  asyncHandler(
    async (
      req: Request,
      res: Response<ApiSuccessResponse<{ scene: Scene; durationMs: number }>>,
    ) => {
      if (!req.auth) throw new UnauthorizedError();
      const scene = await loadOwnedScene(req.params.id, req.auth.userId);
      const input = updateSceneSchema.parse(req.body);

      if (input.engineType !== undefined) scene.engineType = input.engineType;
      if (input.durationMs !== undefined) scene.durationMs = input.durationMs;
      if (input.sceneSpec !== undefined) {
        scene.sceneSpec = input.sceneSpec;
        if (input.durationMs === undefined) {
          scene.durationMs = input.sceneSpec.durationMs;
        }
      }
      if (input.codeSnapshot !== undefined && input.codeSnapshot !== scene.codeSnapshot) {
        scene.codeSnapshot = input.codeSnapshot;
        scene.codeVersion += 1;
      }

      await scene.save();
      const totalDurationMs = await recalculateProjectDuration(scene.projectId);

      res.status(200).json({
        success: true,
        requestId: req.requestId,
        data: {
          scene: toPublicScene(scene),
          durationMs: totalDurationMs,
        },
      });
    },
  ),
);

scenesRouter.delete(
  "/:id",
  asyncHandler(
    async (
      req: Request,
      res: Response<ApiSuccessResponse<{ deletedSceneId: string; durationMs: number }>>,
    ) => {
      if (!req.auth) throw new UnauthorizedError();
      const scene = await loadOwnedScene(req.params.id, req.auth.userId);

      await SceneModel.deleteOne({ _id: scene._id });
      await normalizeSceneOrder(scene.projectId);
      const totalDurationMs = await recalculateProjectDuration(scene.projectId);

      res.status(200).json({
        success: true,
        requestId: req.requestId,
        data: {
          deletedSceneId: scene._id.toString(),
          durationMs: totalDurationMs,
        },
      });
    },
  ),
);

scenesRouter.post(
  "/:id/duplicate",
  asyncHandler(
    async (
      req: Request,
      res: Response<ApiSuccessResponse<{ scene: Scene; durationMs: number }>>,
    ) => {
      if (!req.auth) throw new UnauthorizedError();
      const source = await loadOwnedScene(req.params.id, req.auth.userId);

      // Shift subsequent scenes down by 1 so the duplicate sits right after the original.
      await SceneModel.updateMany(
        { projectId: source.projectId, order: { $gt: source.order } },
        { $inc: { order: 1 } },
      );

      const cloned = await SceneModel.create({
        projectId: source.projectId,
        order: source.order + 1,
        engineType: source.engineType,
        durationMs: source.durationMs,
        sceneSpec: source.sceneSpec,
        codeSnapshot: source.codeSnapshot,
        codeVersion: source.codeVersion,
      });

      const totalDurationMs = await recalculateProjectDuration(source.projectId);

      res.status(201).json({
        success: true,
        requestId: req.requestId,
        data: {
          scene: toPublicScene(cloned),
          durationMs: totalDurationMs,
        },
      });
    },
  ),
);
