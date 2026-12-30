import type { User } from "@codemotion/shared";
import "express-serve-static-core";

export interface AuthContext {
  userId: string;
  sessionId: string;
  sessionTokenHash: string;
  user: User;
}

declare module "express-serve-static-core" {
  interface Request {
    requestId?: string;
    auth?: AuthContext;
  }
}
