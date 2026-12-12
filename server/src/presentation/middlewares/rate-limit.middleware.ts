import rateLimit from "express-rate-limit";
import type { RequestHandler } from "express";
import { env } from "../../shared/config/env";

interface RateLimiterOptions {
  windowMs?: number;
  limit?: number;
  skipInTest?: boolean;
}

/**
 * Creates a rate-limiting middleware for authentication endpoints.
 */
export function createAuthRateLimiter(
  options: RateLimiterOptions = {},
): RequestHandler {
  const {
    windowMs = 15 * 60 * 1000,
    limit = 20,
    skipInTest = true,
  } = options;

  return rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: () => skipInTest && env.NODE_ENV === "test",
    message: {
      success: false,
      message: "Too many authentication attempts, please try again later.",
    },
  });
}
