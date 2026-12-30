import type { NextFunction, Request, Response } from "express";
import { config } from "../config/env";
import { SessionModel } from "../models/Session";
import { UserModel, toPublicUser } from "../models/User";
import { asyncHandler } from "../utils/asyncHandler";
import { hashSessionToken, parseCookieHeader } from "../utils/auth";
import { ForbiddenError, UnauthorizedError } from "../utils/errors";

export function readSessionToken(req: Request): string | undefined {
  const cookies = parseCookieHeader(req.headers.cookie);
  const value = cookies[config.sessionCookieName];
  return value && value.length > 0 ? value : undefined;
}

export function setSessionCookie(res: Response, rawToken: string, expiresAt: Date): void {
  const maxAgeSeconds = Math.max(0, Math.floor((expiresAt.getTime() - Date.now()) / 1000));
  res.cookie(config.sessionCookieName, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: config.isProd,
    path: "/",
    expires: expiresAt,
    maxAge: maxAgeSeconds * 1000,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(config.sessionCookieName, {
    httpOnly: true,
    sameSite: "lax",
    secure: config.isProd,
    path: "/",
  });
}

export const requireAuth = asyncHandler(
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    const rawToken = readSessionToken(req);
    if (!rawToken) {
      throw new UnauthorizedError("Please sign in to continue");
    }

    const tokenHash = hashSessionToken(rawToken);
    const session = await SessionModel.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    }).lean();

    if (!session) {
      clearSessionCookie(res);
      throw new UnauthorizedError("Session expired or invalid. Please sign in again.");
    }

    const userDoc = await UserModel.findById(session.userId).lean();
    if (!userDoc) {
      await SessionModel.deleteOne({ _id: session._id });
      clearSessionCookie(res);
      throw new UnauthorizedError("Account not found for this session");
    }

    req.auth = {
      userId: userDoc._id.toString(),
      sessionId: session._id.toString(),
      sessionTokenHash: tokenHash,
      user: toPublicUser(userDoc),
    };

    next();
  },
);

/**
 * Reusable server-side ownership guard (T-016).
 * Always call this (or scope DB queries by ownerId) for private resources.
 */
export function assertOwnership(
  resourceOwnerId: { toString(): string } | string,
  authenticatedUserId: string,
): void {
  if (resourceOwnerId.toString() !== authenticatedUserId) {
    throw new ForbiddenError("You do not have access to this resource");
  }
}
