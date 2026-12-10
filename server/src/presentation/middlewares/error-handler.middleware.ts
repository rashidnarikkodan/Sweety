import type { ErrorRequestHandler } from "express";
import { error } from "../../shared/utils/error";
import { AppError } from "../../domain/errors";

export const errorHandler: ErrorRequestHandler = (
    err,
    _req,
    res,
    _next
) => {
    console.error(err);

    if (err instanceof AppError) {
        error(res, err.status, err.message);
        return;
    }

    error(res, 500, "Internal server error");
};