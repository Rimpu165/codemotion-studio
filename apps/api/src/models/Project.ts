import {
  ASPECT_RATIOS,
  DEFAULT_COMPOSITION,
  PROJECT_STATUSES,
  type AspectRatio,
  type Project,
  type ProjectSettings,
  type ProjectStatus,
} from "@codemotion/shared";
import { Schema, model, type Types } from "mongoose";

export interface ProjectDocument {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
  title: string;
  description: string;
  status: ProjectStatus;
  aspectRatio: AspectRatio;
  resolution: { width: number; height: number };
  fps: number;
  durationMs: number;
  settings: ProjectSettings;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<ProjectDocument>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: PROJECT_STATUSES,
      default: "draft",
      required: true,
    },
    aspectRatio: {
      type: String,
      enum: ASPECT_RATIOS,
      default: "9:16",
      required: true,
    },
    resolution: {
      width: { type: Number, default: DEFAULT_COMPOSITION.width, required: true },
      height: { type: Number, default: DEFAULT_COMPOSITION.height, required: true },
    },
    fps: {
      type: Number,
      default: DEFAULT_COMPOSITION.fps,
      required: true,
      min: 1,
      max: 60,
    },
    durationMs: {
      type: Number,
      default: 0,
      required: true,
      min: 0,
    },
    settings: {
      previewQuality: {
        type: String,
        enum: ["low", "medium", "high"],
        default: "medium",
        required: true,
      },
      lastOpenedSceneId: {
        type: String,
        required: false,
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

projectSchema.index({ ownerId: 1, updatedAt: -1 });
projectSchema.index({ ownerId: 1, status: 1 });

export const ProjectModel = model<ProjectDocument>("Project", projectSchema);

export function toPublicProject(doc: ProjectDocument): Project {
  return {
    id: doc._id.toString(),
    ownerId: doc.ownerId.toString(),
    title: doc.title,
    description: doc.description,
    status: doc.status,
    aspectRatio: doc.aspectRatio,
    resolution: {
      width: doc.resolution.width,
      height: doc.resolution.height,
    },
    fps: doc.fps,
    durationMs: doc.durationMs,
    settings: {
      previewQuality: doc.settings.previewQuality,
      ...(doc.settings.lastOpenedSceneId
        ? { lastOpenedSceneId: doc.settings.lastOpenedSceneId }
        : {}),
    },
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
