import type { ExportRecord } from "@codemotion/shared";
import { Schema, model, type Types } from "mongoose";

export interface ExportDocument {
  _id: Types.ObjectId;
  projectId: Types.ObjectId;
  ownerId: Types.ObjectId;
  renderJobId: Types.ObjectId;
  storageKey: string;
  width: number;
  height: number;
  fps: number;
  durationMs: number;
  fileSizeBytes: number;
  expiresAt?: Date;
  createdAt: Date;
}

const exportSchema = new Schema<ExportDocument>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    renderJobId: { type: Schema.Types.ObjectId, ref: "RenderJob", required: true },
    storageKey: { type: String, required: true, maxlength: 512 },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
    fps: { type: Number, required: true },
    durationMs: { type: Number, required: true },
    fileSizeBytes: { type: Number, required: true },
    expiresAt: { type: Date, required: false },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

exportSchema.index({ projectId: 1, createdAt: -1 });

export const ExportModel = model<ExportDocument>("Export", exportSchema);

export function toPublicExport(doc: ExportDocument): ExportRecord {
  return {
    id: doc._id.toString(),
    projectId: doc.projectId.toString(),
    renderJobId: doc.renderJobId.toString(),
    storageKey: doc.storageKey,
    width: doc.width,
    height: doc.height,
    fps: doc.fps,
    durationMs: doc.durationMs,
    fileSizeBytes: doc.fileSizeBytes,
    createdAt: doc.createdAt.toISOString(),
  };
}
