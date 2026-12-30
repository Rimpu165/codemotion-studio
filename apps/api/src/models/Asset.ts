import { ASSET_TYPES, type Asset, type AssetType } from "@codemotion/shared";
import { Schema, model, type Types } from "mongoose";

export interface AssetDocument {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
  projectId?: Types.ObjectId;
  type: AssetType;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  originalName: string;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const assetSchema = new Schema<AssetDocument>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: false, index: true },
    type: { type: String, enum: ASSET_TYPES, required: true },
    mimeType: { type: String, required: true, maxlength: 120 },
    sizeBytes: { type: Number, required: true, min: 1 },
    storageKey: { type: String, required: true, unique: true, maxlength: 512 },
    originalName: { type: String, required: true, maxlength: 255 },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

assetSchema.index({ ownerId: 1, createdAt: -1 });

export const AssetModel = model<AssetDocument>("Asset", assetSchema);

export function toPublicAsset(doc: AssetDocument): Asset {
  return {
    id: doc._id.toString(),
    ownerId: doc.ownerId.toString(),
    type: doc.type,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    storageKey: doc.storageKey,
    originalName: doc.originalName,
    metadata: doc.metadata ?? {},
    createdAt: doc.createdAt.toISOString(),
  };
}
