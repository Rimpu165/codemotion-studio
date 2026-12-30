import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/errors";

interface RateBucket {
  count: number;
  resetAt: number;
}

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  name: string;
}

/**
 * Lightweight in-memory sliding-window rate limiter (M17).
 * Replace with Redis-backed store when scaling API to multiple horizontal replicas.
 */
export function createRateLimiter(options: RateLimitOptions) {
  const buckets = new Map<string, RateBucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.auth?.userId ?? req.ip ?? "anonymous";
    const now = Date.now();
    const existing = buckets.get(key);

    if (!existing || now >= existing.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      res.setHeader("X-RateLimit-Remaining", String(Math.max(0, options.maxRequests - 1)));
      next();
      return;
    }

    existing.count += 1;
    const remaining = Math.max(0, options.maxRequests - existing.count);
    res.setHeader("X-RateLimit-Remaining", String(remaining));

    if (existing.count > options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader("Retry-After", String(retryAfterSec));
      next(
        new AppError(
          429,
          "RATE_LIMITED",
          `Too many requests to ${options.name}. Retry in ${retryAfterSec}s.`,
        ),
      );
      return;
    }

    next();
  };
}
