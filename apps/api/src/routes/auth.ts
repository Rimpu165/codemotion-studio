import type { ApiSuccessResponse, AuthSessionResponse, User } from "@codemotion/shared";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { config } from "../config/env";
import {
  clearSessionCookie,
  readSessionToken,
  requireAuth,
  setSessionCookie,
} from "../middleware/auth";
import { SessionModel } from "../models/Session";
import { UserModel, toPublicUser } from "../models/User";
import { asyncHandler } from "../utils/asyncHandler";
import {
  consumeDummyPasswordCheck,
  createSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "../utils/auth";
import { ConflictError, UnauthorizedError } from "../utils/errors";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  password: z.string().min(1, "Password is required").max(128),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
});

async function issueSession(req: Request, res: Response, userId: string): Promise<Date> {
  const { rawToken, tokenHash } = createSessionToken();
  const expiresAt = new Date(Date.now() + config.sessionTtlDays * 24 * 60 * 60 * 1000);
  const userAgent = req.header("user-agent")?.slice(0, 512);

  await SessionModel.create({
    userId,
    tokenHash,
    userAgent,
    expiresAt,
  });

  setSessionCookie(res, rawToken, expiresAt);
  return expiresAt;
}

function isMongoDuplicateKeyError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: number }).code === 11000
  );
}

export const authRouter = Router();

authRouter.post(
  "/register",
  asyncHandler(async (req: Request, res: Response<ApiSuccessResponse<AuthSessionResponse>>) => {
    const input = registerSchema.parse(req.body);

    const existing = await UserModel.findOne({ email: input.email }).select("_id").lean();
    if (existing) {
      throw new ConflictError("An account with this email already exists");
    }

    const passwordHash = await hashPassword(input.password);

    let createdUser;
    try {
      createdUser = await UserModel.create({
        name: input.name,
        email: input.email,
        passwordHash,
        authProvider: "local",
      });
    } catch (err) {
      if (isMongoDuplicateKeyError(err)) {
        throw new ConflictError("An account with this email already exists");
      }
      throw err;
    }

    const expiresAt = await issueSession(req, res, createdUser._id.toString());

    res.status(201).json({
      success: true,
      requestId: req.requestId,
      data: {
        user: toPublicUser(createdUser),
        expiresAt: expiresAt.toISOString(),
      },
    });
  }),
);

authRouter.post(
  "/login",
  asyncHandler(async (req: Request, res: Response<ApiSuccessResponse<AuthSessionResponse>>) => {
    const input = loginSchema.parse(req.body);

    const userDoc = await UserModel.findOne({ email: input.email }).select("+passwordHash").lean();

    if (!userDoc || !userDoc.passwordHash) {
      await consumeDummyPasswordCheck(input.password);
      throw new UnauthorizedError("Invalid email or password");
    }

    const passwordMatches = await verifyPassword(input.password, userDoc.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const expiresAt = await issueSession(req, res, userDoc._id.toString());

    res.status(200).json({
      success: true,
      requestId: req.requestId,
      data: {
        user: toPublicUser(userDoc),
        expiresAt: expiresAt.toISOString(),
      },
    });
  }),
);

authRouter.post(
  "/logout",
  asyncHandler(async (req: Request, res: Response<ApiSuccessResponse<{ loggedOut: true }>>) => {
    const rawToken = readSessionToken(req);
    if (rawToken) {
      await SessionModel.deleteOne({ tokenHash: hashSessionToken(rawToken) });
    }

    clearSessionCookie(res);

    res.status(200).json({
      success: true,
      requestId: req.requestId,
      data: { loggedOut: true },
    });
  }),
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req: Request, res: Response<ApiSuccessResponse<{ user: User }>>) => {
    if (!req.auth) {
      throw new UnauthorizedError();
    }

    res.status(200).json({
      success: true,
      requestId: req.requestId,
      data: { user: req.auth.user },
    });
  }),
);

authRouter.patch(
  "/me",
  requireAuth,
  asyncHandler(async (req: Request, res: Response<ApiSuccessResponse<{ user: User }>>) => {
    if (!req.auth) {
      throw new UnauthorizedError();
    }

    const input = updateProfileSchema.parse(req.body);
    const updated = await UserModel.findByIdAndUpdate(
      req.auth.userId,
      { $set: { name: input.name } },
      { new: true, runValidators: true },
    ).lean();

    if (!updated) {
      throw new UnauthorizedError("Account not found");
    }

    res.status(200).json({
      success: true,
      requestId: req.requestId,
      data: { user: toPublicUser(updated) },
    });
  }),
);
