import crypto from "node:crypto";
import { ASSET_TYPES, type ApiSuccessResponse, type Asset } from "@codemotion/shared";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { assertOwnership, requireAuth } from "../middleware/auth";
import { AssetModel, toPublicAsset } from "../models/Asset";
import {
  createPresignedDownloadUrl,
  createPresignedUploadUrl,
  deleteStoredObject,
  isStorageConfigured,
} from "../services/storage";
import { asyncHandler } from "../utils/asyncHandler";
import { BadRequestError, NotFoundError, UnauthorizedError } from "../utils/errors";
import { logger } from "../utils/logger";
import { parseObjectId } from "../utils/objectId";

const MAX_ASSET_BYTES = 25 * 1024 * 1024; // 25 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/aac",
  "audio/ogg",
  "video/mp4",
  "video/webm",
]);

const uploadUrlSchema = z.object({
  type: z.enum(ASSET_TYPES),
  mimeType: z.string().trim().min(3).max(120),
  sizeBytes: z.number().int().min(1).max(MAX_ASSET_BYTES),
  originalName: z.string().trim().min(1).max(255),
});

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
}

export const assetsRouter = Router();
assetsRouter.use(requireAuth);

assetsRouter.post(
  "/upload-url",
  asyncHandler(
    async (
      req: Request,
      res: Response<
        ApiSuccessResponse<{
          asset: Asset;
          uploadUrl: string | null;
          storageConfigured: boolean;
        }>
      >,
    ) => {
      if (!req.auth) throw new UnauthorizedError();
      const input = uploadUrlSchema.parse(req.body);

      if (!ALLOWED_MIME_TYPES.has(input.mimeType)) {
        throw new BadRequestError(`Unsupported MIME type: ${input.mimeType}`);
      }

      const safeName = sanitizeFileName(input.originalName);
      const storageKey = `users/${req.auth.userId}/${input.type}/${crypto.randomUUID()}-${safeName}`;
      const storageConfigured = isStorageConfigured();
      const uploadUrl = storageConfigured
        ? await createPresignedUploadUrl(storageKey, input.mimeType)
        : null;

      const asset = await AssetModel.create({
        ownerId: req.auth.userId,
        type: input.type,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        storageKey,
        originalName: input.originalName,
        metadata: { storageConfigured },
      });

      res.status(201).json({
        success: true,
        requestId: req.requestId,
        data: {
          asset: toPublicAsset(asset),
          uploadUrl,
          storageConfigured,
        },
      });
    },
  ),
);

assetsRouter.get(
  "/",
  asyncHandler(async (req: Request, res: Response<ApiSuccessResponse<{ assets: Asset[] }>>) => {
    if (!req.auth) throw new UnauthorizedError();
    const docs = await AssetModel.find({ ownerId: req.auth.userId })
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json({
      success: true,
      requestId: req.requestId,
      data: { assets: docs.map(toPublicAsset) },
    });
  }),
);

assetsRouter.get(
  "/:id/download-url",
  asyncHandler(
    async (
      req: Request,
      res: Response<ApiSuccessResponse<{ downloadUrl: string; expiresInSeconds: number }>>,
    ) => {
      if (!req.auth) throw new UnauthorizedError();
      const assetId = parseObjectId(req.params.id, "asset ID");
      const asset = await AssetModel.findById(assetId).lean();
      if (!asset) throw new NotFoundError("Asset not found");
      assertOwnership(asset.ownerId, req.auth.userId);

      if (!isStorageConfigured()) {
        throw new BadRequestError("Object storage is not configured on this server");
      }

      const expiresInSeconds = 900;
      const downloadUrl = await createPresignedDownloadUrl(asset.storageKey, expiresInSeconds);

      res.status(200).json({
        success: true,
        requestId: req.requestId,
        data: { downloadUrl, expiresInSeconds },
      });
    },
  ),
);

assetsRouter.delete(
  "/:id",
  asyncHandler(
    async (req: Request, res: Response<ApiSuccessResponse<{ deletedAssetId: string }>>) => {
      if (!req.auth) throw new UnauthorizedError();
      const assetId = parseObjectId(req.params.id, "asset ID");
      const asset = await AssetModel.findById(assetId);
      if (!asset) throw new NotFoundError("Asset not found");
      assertOwnership(asset.ownerId, req.auth.userId);

      if (isStorageConfigured()) {
        try {
          await deleteStoredObject(asset.storageKey);
        } catch (err) {
          logger.warn(
            { err, storageKey: asset.storageKey },
            "Failed to delete object from S3 storage; proceeding with metadata cleanup",
          );
        }
      }

      await AssetModel.deleteOne({ _id: asset._id });
      res.status(200).json({
        success: true,
        requestId: req.requestId,
        data: { deletedAssetId: asset._id.toString() },
      });
    },
  ),
);
