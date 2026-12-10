import type { Request, Response, NextFunction } from "express";
import { NotFoundError } from "../../domain/errors";

export function notFoundHandler(
    req: Request,
    _res: Response,
    next: NextFunction
) {
    next(new NotFoundError(`Route ${req.originalUrl} not found`));
}