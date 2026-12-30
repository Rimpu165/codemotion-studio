import { Types } from "mongoose";
import { BadRequestError } from "./errors";

export function parseObjectId(value: string | undefined, label = "ID"): Types.ObjectId {
  if (!value || !Types.ObjectId.isValid(value)) {
    throw new BadRequestError(`Invalid ${label}`);
  }
  return new Types.ObjectId(value);
}
