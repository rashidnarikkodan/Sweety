import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { BadRequestError } from "../../../src/domain/errors";
import { validateBody } from "../../../src/presentation/middlewares/validate.middleware";

describe("validateBody middleware", () => {
  const schema = z.object({
    name: z.string().trim().min(2, "Name too short"),
  });

  it("assigns parsed body and calls next() on valid input", () => {
    const middleware = validateBody(schema);
    const req = { body: { name: "  Alice  ", extra: "ignored" } } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    middleware(req, res, next);

    expect(req.body).toEqual({ name: "Alice" });
    expect(next).toHaveBeenCalledWith();
  });

  it("passes BadRequestError to next() on invalid or missing body", () => {
    const middleware = validateBody(schema);
    const req = { body: undefined } as Request;
    const res = {} as Response;
    const next = vi.fn();

    middleware(req, res, next as unknown as NextFunction);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0]?.[0];
    expect(err).toBeInstanceOf(BadRequestError);
  });
});
