import {
  ASPECT_RATIOS,
  DEFAULT_COMPOSITION,
  ENGINE_TYPES,
  PROJECT_STATUSES,
  createDefaultSceneSpec,
  type ApiSuccessResponse,
  type Project,
  type ProjectWithScenesResponse,
  type Scene,
} from "@codemotion/shared";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { assertOwnership, requireAuth } from "../middleware/auth";
import { ProjectModel, toPublicProject } from "../models/Project";
import { SceneModel, toPublicScene } from "../models/Scene";
import { recalculateProjectDuration } from "../services/projectDuration";
import { asyncHandler } from "../utils/asyncHandler";
import { BadRequestError, NotFoundError, UnauthorizedError } from "../utils/errors";
import { parseObjectId } from "../utils/objectId";

export const sceneSpecBaseSchema = z
  .object({
    schemaVersion: z.literal(1),
    engine: z.enum(ENGINE_TYPES),
    durationMs: z.number().int().min(100).max(120_000),
    composition: z.object({
      width: z.number().int().min(100).max(4096),
      height: z.number().int().min(100).max(4096),
      fps: z.number().int().min(1).max(60),
    }),
    background: z.string().min(1).max(64),
  })
  .passthrough();

const createProjectSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  description: z.string().trim().max(1000).optional(),
  aspectRatio: z.enum(ASPECT_RATIOS).optional(),
  fps: z.number().int().min(1).max(60).optional(),
  width: z.number().int().min(100).max(4096).optional(),
  height: z.number().int().min(100).max(4096).optional(),
});

const updateProjectSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  status: z.enum(PROJECT_STATUSES).optional(),
  fps: z.number().int().min(1).max(60).optional(),
  settings: z
    .object({
      previewQuality: z.enum(["low", "medium", "high"]).optional(),
      lastOpenedSceneId: z.string().max(64).optional(),
    })
    .optional(),
});

const createSceneSchema = z.object({
  engineType: z.enum(ENGINE_TYPES),
  durationMs: z.number().int().min(100).max(120_000).optional(),
  sceneSpec: sceneSpecBaseSchema.optional(),
  codeSnapshot: z.string().max(100_000).optional(),
});

const reorderScenesSchema = z.object({
  orderedSceneIds: z.array(z.string().min(1)).min(1),
});

async function loadOwnedProject(projectIdParam: string | undefined, userId: string) {
  const projectId = parseObjectId(projectIdParam, "project ID");
  const project = await ProjectModel.findById(projectId);
  if (!project) {
    throw new NotFoundError("Project not found");
  }
  assertOwnership(project.ownerId, userId);
  return project;
}

export const projectsRouter = Router();
projectsRouter.use(requireAuth);

projectsRouter.post(
  "/",
  asyncHandler(async (req: Request, res: Response<ApiSuccessResponse<{ project: Project }>>) => {
    if (!req.auth) throw new UnauthorizedError();
    const input = createProjectSchema.parse(req.body);

    const project = await ProjectModel.create({
      ownerId: req.auth.userId,
      title: input.title,
      description: input.description ?? "",
      status: "draft",
      aspectRatio: input.aspectRatio ?? "9:16",
      resolution: {
        width: input.width ?? DEFAULT_COMPOSITION.width,
        height: input.height ?? DEFAULT_COMPOSITION.height,
      },
      fps: input.fps ?? DEFAULT_COMPOSITION.fps,
      durationMs: 0,
      settings: { previewQuality: "medium" },
    });

    res.status(201).json({
      success: true,
      requestId: req.requestId,
      data: { project: toPublicProject(project) },
    });
  }),
);

projectsRouter.get(
  "/",
  asyncHandler(async (req: Request, res: Response<ApiSuccessResponse<{ projects: Project[] }>>) => {
    if (!req.auth) throw new UnauthorizedError();

    const docs = await ProjectModel.find({ ownerId: req.auth.userId })
      .sort({ updatedAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      requestId: req.requestId,
      data: { projects: docs.map(toPublicProject) },
    });
  }),
);

projectsRouter.get(
  "/:id",
  asyncHandler(
    async (req: Request, res: Response<ApiSuccessResponse<ProjectWithScenesResponse>>) => {
      if (!req.auth) throw new UnauthorizedError();
      const project = await loadOwnedProject(req.params.id, req.auth.userId);
      const scenes = await SceneModel.find({ projectId: project._id }).sort({ order: 1 }).lean();

      res.status(200).json({
        success: true,
        requestId: req.requestId,
        data: {
          project: toPublicProject(project),
          scenes: scenes.map(toPublicScene),
        },
      });
    },
  ),
);

projectsRouter.patch(
  "/:id",
  asyncHandler(async (req: Request, res: Response<ApiSuccessResponse<{ project: Project }>>) => {
    if (!req.auth) throw new UnauthorizedError();
    const project = await loadOwnedProject(req.params.id, req.auth.userId);
    const input = updateProjectSchema.parse(req.body);

    if (input.title !== undefined) project.title = input.title;
    if (input.description !== undefined) project.description = input.description;
    if (input.status !== undefined) project.status = input.status;
    if (input.fps !== undefined) project.fps = input.fps;
    if (input.settings) {
      if (input.settings.previewQuality !== undefined) {
        project.settings.previewQuality = input.settings.previewQuality;
      }
      if (input.settings.lastOpenedSceneId !== undefined) {
        project.settings.lastOpenedSceneId = input.settings.lastOpenedSceneId;
      }
    }

    await project.save();

    res.status(200).json({
      success: true,
      requestId: req.requestId,
      data: { project: toPublicProject(project) },
    });
  }),
);

projectsRouter.delete(
  "/:id",
  asyncHandler(
    async (req: Request, res: Response<ApiSuccessResponse<{ deletedProjectId: string }>>) => {
      if (!req.auth) throw new UnauthorizedError();
      const project = await loadOwnedProject(req.params.id, req.auth.userId);

      await SceneModel.deleteMany({ projectId: project._id });
      await ProjectModel.deleteOne({ _id: project._id });

      res.status(200).json({
        success: true,
        requestId: req.requestId,
        data: { deletedProjectId: project._id.toString() },
      });
    },
  ),
);

projectsRouter.post(
  "/:id/duplicate",
  asyncHandler(
    async (req: Request, res: Response<ApiSuccessResponse<ProjectWithScenesResponse>>) => {
      if (!req.auth) throw new UnauthorizedError();
      const source = await loadOwnedProject(req.params.id, req.auth.userId);
      const sourceScenes = await SceneModel.find({ projectId: source._id })
        .sort({ order: 1 })
        .lean();

      const copyTitle = `${source.title} (Copy)`.slice(0, 120);
      const clonedProject = await ProjectModel.create({
        ownerId: req.auth.userId,
        title: copyTitle,
        description: source.description,
        status: "draft",
        aspectRatio: source.aspectRatio,
        resolution: { ...source.resolution },
        fps: source.fps,
        durationMs: source.durationMs,
        settings: {
          previewQuality: source.settings.previewQuality,
        },
      });

      const clonedScenes =
        sourceScenes.length > 0
          ? await SceneModel.insertMany(
              sourceScenes.map((scene) => ({
                projectId: clonedProject._id,
                order: scene.order,
                engineType: scene.engineType,
                durationMs: scene.durationMs,
                sceneSpec: scene.sceneSpec,
                codeSnapshot: scene.codeSnapshot,
                codeVersion: scene.codeVersion,
              })),
            )
          : [];

      res.status(201).json({
        success: true,
        requestId: req.requestId,
        data: {
          project: toPublicProject(clonedProject),
          scenes: clonedScenes.map(toPublicScene),
        },
      });
    },
  ),
);

projectsRouter.post(
  "/:id/scenes",
  asyncHandler(
    async (
      req: Request,
      res: Response<ApiSuccessResponse<{ scene: Scene; durationMs: number }>>,
    ) => {
      if (!req.auth) throw new UnauthorizedError();
      const project = await loadOwnedProject(req.params.id, req.auth.userId);
      const input = createSceneSchema.parse(req.body);

      const durationMs = input.durationMs ?? input.sceneSpec?.durationMs ?? 5000;
      const currentCount = await SceneModel.countDocuments({ projectId: project._id });
      const sceneSpec = input.sceneSpec ?? createDefaultSceneSpec(input.engineType, durationMs);

      const createdScene = await SceneModel.create({
        projectId: project._id,
        order: currentCount,
        engineType: input.engineType,
        durationMs,
        sceneSpec,
        codeSnapshot: input.codeSnapshot ?? JSON.stringify(sceneSpec, null, 2),
        codeVersion: 1,
      });

      const totalDurationMs = await recalculateProjectDuration(project._id);

      res.status(201).json({
        success: true,
        requestId: req.requestId,
        data: {
          scene: toPublicScene(createdScene),
          durationMs: totalDurationMs,
        },
      });
    },
  ),
);

projectsRouter.post(
  "/:id/scenes/reorder",
  asyncHandler(async (req: Request, res: Response<ApiSuccessResponse<{ scenes: Scene[] }>>) => {
    if (!req.auth) throw new UnauthorizedError();
    const project = await loadOwnedProject(req.params.id, req.auth.userId);
    const { orderedSceneIds } = reorderScenesSchema.parse(req.body);

    const existingScenes = await SceneModel.find({ projectId: project._id }).select("_id").lean();
    const existingIds = new Set(existingScenes.map((s) => s._id.toString()));
    const requestedIds = new Set(orderedSceneIds);

    if (
      existingIds.size !== orderedSceneIds.length ||
      requestedIds.size !== orderedSceneIds.length ||
      orderedSceneIds.some((id) => !existingIds.has(id))
    ) {
      throw new BadRequestError(
        "orderedSceneIds must contain every scene ID in this project exactly once",
      );
    }

    await SceneModel.bulkWrite(
      orderedSceneIds.map((sceneId, order) => ({
        updateOne: {
          filter: { _id: parseObjectId(sceneId, "scene ID"), projectId: project._id },
          update: { $set: { order } },
        },
      })),
    );

    const reordered = await SceneModel.find({ projectId: project._id }).sort({ order: 1 }).lean();

    res.status(200).json({
      success: true,
      requestId: req.requestId,
      data: { scenes: reordered.map(toPublicScene) },
    });
  }),
);
