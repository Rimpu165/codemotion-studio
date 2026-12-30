import type {
  ApiSuccessResponse,
  ExportRecord,
  RenderJob,
  RenderSettings,
} from "@codemotion/shared";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { assertOwnership, requireAuth } from "../middleware/auth";
import { ExportModel, toPublicExport } from "../models/Export";
import { ProjectModel } from "../models/Project";
import { RenderJobModel, toPublicRenderJob } from "../models/RenderJob";
import { SceneModel } from "../models/Scene";
import { asyncHandler } from "../utils/asyncHandler";
import { BadRequestError, NotFoundError, UnauthorizedError } from "../utils/errors";
import { parseObjectId } from "../utils/objectId";

export const EXPORT_PRESETS: Readonly<Record<"draft" | "final_1080x1920", RenderSettings>> = {
  draft: {
    preset: "draft",
    width: 540,
    height: 960,
    fps: 30,
  },
  final_1080x1920: {
    preset: "final_1080x1920",
    width: 1080,
    height: 1920,
    fps: 30,
  },
};

const createRenderSchema = z.object({
  preset: z.enum(["draft", "final_1080x1920"]).default("final_1080x1920"),
});

export const rendersRouter = Router();
rendersRouter.use(requireAuth);

rendersRouter.post(
  "/projects/:id/render",
  asyncHandler(
    async (req: Request, res: Response<ApiSuccessResponse<{ renderJob: RenderJob }>>) => {
      if (!req.auth) throw new UnauthorizedError();
      const projectId = parseObjectId(req.params.id, "project ID");
      const project = await ProjectModel.findById(projectId).lean();
      if (!project) throw new NotFoundError("Project not found");
      assertOwnership(project.ownerId, req.auth.userId);

      const sceneCount = await SceneModel.countDocuments({ projectId });
      if (sceneCount === 0) {
        throw new BadRequestError("Add at least one scene before queueing a render");
      }

      const { preset } = createRenderSchema.parse(req.body ?? {});
      const settings = EXPORT_PRESETS[preset];

      const job = await RenderJobModel.create({
        projectId,
        ownerId: req.auth.userId,
        status: "queued",
        progress: 0,
        attempts: 1,
        settings,
      });

      // Return 202 Accepted — actual encoding runs in the isolated apps/renderer worker.
      res.status(202).json({
        success: true,
        requestId: req.requestId,
        data: { renderJob: toPublicRenderJob(job) },
      });
    },
  ),
);

rendersRouter.get(
  "/projects/:id/render-jobs",
  asyncHandler(
    async (req: Request, res: Response<ApiSuccessResponse<{ renderJobs: RenderJob[] }>>) => {
      if (!req.auth) throw new UnauthorizedError();
      const projectId = parseObjectId(req.params.id, "project ID");
      const project = await ProjectModel.findById(projectId).select("ownerId").lean();
      if (!project) throw new NotFoundError("Project not found");
      assertOwnership(project.ownerId, req.auth.userId);

      const jobs = await RenderJobModel.find({ projectId }).sort({ createdAt: -1 }).lean();
      res.status(200).json({
        success: true,
        requestId: req.requestId,
        data: { renderJobs: jobs.map(toPublicRenderJob) },
      });
    },
  ),
);

rendersRouter.get(
  "/render-jobs/:id",
  asyncHandler(
    async (req: Request, res: Response<ApiSuccessResponse<{ renderJob: RenderJob }>>) => {
      if (!req.auth) throw new UnauthorizedError();
      const jobId = parseObjectId(req.params.id, "render job ID");
      const job = await RenderJobModel.findById(jobId).lean();
      if (!job) throw new NotFoundError("Render job not found");
      assertOwnership(job.ownerId, req.auth.userId);

      res.status(200).json({
        success: true,
        requestId: req.requestId,
        data: { renderJob: toPublicRenderJob(job) },
      });
    },
  ),
);

rendersRouter.post(
  "/render-jobs/:id/retry",
  asyncHandler(
    async (req: Request, res: Response<ApiSuccessResponse<{ renderJob: RenderJob }>>) => {
      if (!req.auth) throw new UnauthorizedError();
      const jobId = parseObjectId(req.params.id, "render job ID");
      const job = await RenderJobModel.findById(jobId);
      if (!job) throw new NotFoundError("Render job not found");
      assertOwnership(job.ownerId, req.auth.userId);

      if (job.status !== "failed" && job.status !== "cancelled") {
        throw new BadRequestError("Only failed or cancelled jobs can be retried");
      }

      job.status = "queued";
      job.progress = 0;
      job.attempts += 1;
      job.error = undefined;
      job.startedAt = undefined;
      job.completedAt = undefined;
      await job.save();

      res.status(202).json({
        success: true,
        requestId: req.requestId,
        data: { renderJob: toPublicRenderJob(job) },
      });
    },
  ),
);

rendersRouter.get(
  "/projects/:id/exports",
  asyncHandler(
    async (req: Request, res: Response<ApiSuccessResponse<{ exports: ExportRecord[] }>>) => {
      if (!req.auth) throw new UnauthorizedError();
      const projectId = parseObjectId(req.params.id, "project ID");
      const project = await ProjectModel.findById(projectId).select("ownerId").lean();
      if (!project) throw new NotFoundError("Project not found");
      assertOwnership(project.ownerId, req.auth.userId);

      const exportsList = await ExportModel.find({ projectId }).sort({ createdAt: -1 }).lean();
      res.status(200).json({
        success: true,
        requestId: req.requestId,
        data: { exports: exportsList.map(toPublicExport) },
      });
    },
  ),
);
