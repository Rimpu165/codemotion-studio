import { ENGINE_TYPES, type EngineType, type Scene, type SceneSpecBase } from "@codemotion/shared";
import { Schema, model, type Types } from "mongoose";

export interface SceneDocument {
  _id: Types.ObjectId;
  projectId: Types.ObjectId;
  order: number;
  engineType: EngineType;
  durationMs: number;
  sceneSpec: SceneSpecBase & Record<string, unknown>;
  codeSnapshot: string;
  codeVersion: number;
  thumbnailAssetId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const sceneSchema = new Schema<SceneDocument>(
  {
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    order: {
      type: Number,
      required: true,
      min: 0,
    },
    engineType: {
      type: String,
      enum: ENGINE_TYPES,
      required: true,
    },
    durationMs: {
      type: Number,
      required: true,
      min: 100,
      max: 120_000,
    },
    sceneSpec: {
      type: Schema.Types.Mixed,
      required: true,
    },
    codeSnapshot: {
      type: String,
      default: "",
      maxlength: 100_000,
    },
    codeVersion: {
      type: Number,
      default: 1,
      min: 1,
      required: true,
    },
    thumbnailAssetId: {
      type: Schema.Types.ObjectId,
      ref: "Asset",
      required: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

sceneSchema.index({ projectId: 1, order: 1 });

export const SceneModel = model<SceneDocument>("Scene", sceneSchema);

export function toPublicScene(doc: SceneDocument): Scene {
  return {
    id: doc._id.toString(),
    projectId: doc.projectId.toString(),
    order: doc.order,
    engineType: doc.engineType,
    durationMs: doc.durationMs,
    sceneSpec: doc.sceneSpec,
    codeSnapshot: doc.codeSnapshot,
    codeVersion: doc.codeVersion,
    ...(doc.thumbnailAssetId ? { thumbnailAssetId: doc.thumbnailAssetId.toString() } : {}),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
