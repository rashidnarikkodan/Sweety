import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodType } from "zod";
import { BadRequestError } from "../../domain/errors";

/**
 * Validates and sanitizes req.body against the provided Zod schema.
 */
export function validateBody<T>(schema: ZodType<T>): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      const firstIssue = result.error.issues[0];
      const message = firstIssue?.message ?? "Invalid request payload";
      next(new BadRequestError(message));
      return;
    }

    req.body = result.data;
    next();
  };
}
