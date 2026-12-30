import {
  RENDER_JOB_STATUSES,
  type RenderJob,
  type RenderJobError,
  type RenderJobStatus,
  type RenderSettings,
} from "@codemotion/shared";
import { Schema, model, type Types } from "mongoose";

export interface RenderJobDocument {
  _id: Types.ObjectId;
  projectId: Types.ObjectId;
  ownerId: Types.ObjectId;
  status: RenderJobStatus;
  progress: number;
  attempts: number;
  settings: RenderSettings;
  outputAssetId?: Types.ObjectId;
  error?: RenderJobError;
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const renderJobSchema = new Schema<RenderJobDocument>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true, index: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    status: { type: String, enum: RENDER_JOB_STATUSES, default: "queued", required: true },
    progress: { type: Number, default: 0, min: 0, max: 100, required: true },
    attempts: { type: Number, default: 1, min: 1, required: true },
    settings: {
      preset: { type: String, enum: ["draft", "final_1080x1920"], required: true },
      width: { type: Number, required: true },
      height: { type: Number, required: true },
      fps: { type: Number, required: true },
    },
    outputAssetId: { type: Schema.Types.ObjectId, ref: "Asset", required: false },
    error: {
      code: { type: String },
      message: { type: String },
      details: { type: String },
    },
    startedAt: { type: Date, required: false },
    completedAt: { type: Date, required: false },
  },
  { timestamps: true, versionKey: false },
);

renderJobSchema.index({ status: 1, createdAt: 1 });
renderJobSchema.index({ projectId: 1, createdAt: -1 });

export const RenderJobModel = model<RenderJobDocument>("RenderJob", renderJobSchema);

export function toPublicRenderJob(doc: RenderJobDocument): RenderJob {
  return {
    id: doc._id.toString(),
    projectId: doc.projectId.toString(),
    ownerId: doc.ownerId.toString(),
    status: doc.status,
    progress: doc.progress,
    settings: { ...doc.settings },
    ...(doc.outputAssetId ? { outputAssetId: doc.outputAssetId.toString() } : {}),
    ...(doc.error?.code ? { error: doc.error } : {}),
    ...(doc.startedAt ? { startedAt: doc.startedAt.toISOString() } : {}),
    ...(doc.completedAt ? { completedAt: doc.completedAt.toISOString() } : {}),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
