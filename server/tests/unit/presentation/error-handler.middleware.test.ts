import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import { ConflictError, NotFoundError } from "../../../src/domain/errors";
import { errorHandler } from "../../../src/presentation/middlewares/error-handler.middleware";
import { notFoundHandler } from "../../../src/presentation/middlewares/not-found";

const createMockRes = () => {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const res = { status, json } as unknown as Response;
  return { res, status, json };
};

describe("errorHandler and notFoundHandler", () => {
  it("errorHandler formats AppError status and message", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { res, status, json } = createMockRes();
    const err = new ConflictError("Email is already registered");

    errorHandler(err, {} as Request, res, vi.fn() as unknown as NextFunction);

    expect(status).toHaveBeenCalledWith(409);
    expect(json).toHaveBeenCalledWith({
      success: false,
      message: "Email is already registered",
    });
  });

  it("errorHandler masks unknown errors with 500 Internal server error", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { res, status, json } = createMockRes();

    errorHandler(
      new Error("unexpected db failure"),
      {} as Request,
      res,
      vi.fn() as unknown as NextFunction,
    );

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      success: false,
      message: "Internal server error",
    });
  });

  it("notFoundHandler forwards NotFoundError with requested URL", () => {
    const req = { originalUrl: "/api/unknown" } as Request;
    const next = vi.fn();

    notFoundHandler(req, {} as Response, next as unknown as NextFunction);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0]?.[0];
    expect(err).toBeInstanceOf(NotFoundError);
    expect(err.status).toBe(404);
    expect(err.message).toBe("Route /api/unknown not found");
  });
});
