import { Schema, model, type Types } from "mongoose";

export interface PromptLogDocument {
  _id: Types.ObjectId;
  ownerId: Types.ObjectId;
  projectId?: Types.ObjectId;
  prompt: string;
  mood?: string;
  provider: string;
  model: string;
  schemaVersion: number;
  shotCount: number;
  warnings: string[];
  createdAt: Date;
}

const promptLogSchema = new Schema<PromptLogDocument>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: false,
      index: true,
    },
    prompt: {
      type: String,
      required: true,
      maxlength: 2000,
    },
    mood: {
      type: String,
      required: false,
      maxlength: 32,
    },
    provider: {
      type: String,
      required: true,
      maxlength: 64,
    },
    model: {
      type: String,
      required: true,
      maxlength: 120,
    },
    schemaVersion: {
      type: Number,
      default: 1,
      required: true,
    },
    shotCount: {
      type: Number,
      default: 0,
      required: true,
    },
    warnings: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

promptLogSchema.index({ ownerId: 1, createdAt: -1 });

export const PromptLogModel = model<PromptLogDocument>("PromptLog", promptLogSchema);
