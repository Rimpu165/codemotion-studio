import { AUTH_PROVIDERS, type AuthProvider, type User } from "@codemotion/shared";
import { Schema, model, type HydratedDocument, type Types } from "mongoose";

export interface UserDocument {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash?: string;
  authProvider: AuthProvider;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: {
      type: String,
      required: false,
      select: false,
    },
    authProvider: {
      type: String,
      enum: AUTH_PROVIDERS,
      default: "local",
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

export const UserModel = model<UserDocument>("User", userSchema);

export function toPublicUser(
  doc: Pick<
    UserDocument | HydratedDocument<UserDocument>,
    "_id" | "name" | "email" | "authProvider" | "createdAt" | "updatedAt"
  >,
): User {
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email,
    authProvider: doc.authProvider,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
