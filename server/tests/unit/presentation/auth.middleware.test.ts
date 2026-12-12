import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import type { ITokenService } from "../../../src/application/interfaces/token-service.interface";
import { UnauthorizedError } from "../../../src/domain/errors";
import { createAuthMiddleware } from "../../../src/presentation/middlewares/auth.middleware";
import { ACCESS_COOKIE_NAME } from "../../../src/shared/constants/auth.constants";

const createMocks = () => {
  const tokenService: ITokenService = {
    signAccessToken: vi.fn(),
    verifyAccessToken: vi.fn(),
    signRefreshToken: vi.fn(),
    verifyRefreshToken: vi.fn(),
    hashToken: vi.fn(),
  };

  const middleware = createAuthMiddleware(tokenService);
  const res = {} as Response;
  const next = vi.fn();

  return { middleware, tokenService, res, next };
};

describe("createAuthMiddleware", () => {
  it("authenticates access token from HTTP-only cookie and sets req.user", () => {
    const { middleware, tokenService, res, next } = createMocks();
    const req = {
      cookies: { [ACCESS_COOKIE_NAME]: "cookie-token" },
      headers: {},
    } as unknown as Request;

    vi.mocked(tokenService.verifyAccessToken).mockReturnValue({
      userId: "user-1",
      email: "alice@example.com",
    });

    middleware(req, res, next as unknown as NextFunction);

    expect(tokenService.verifyAccessToken).toHaveBeenCalledWith("cookie-token");
    expect(req.user).toEqual({
      userId: "user-1",
      email: "alice@example.com",
    });
    expect(next).toHaveBeenCalledWith();
  });

  it("authenticates access token from Authorization Bearer header when cookie is absent", () => {
    const { middleware, tokenService, res, next } = createMocks();
    const req = {
      cookies: {},
      headers: { authorization: "Bearer header-token" },
    } as unknown as Request;

    vi.mocked(tokenService.verifyAccessToken).mockReturnValue({
      userId: "user-2",
      email: "bob@example.com",
    });

    middleware(req, res, next as unknown as NextFunction);

    expect(tokenService.verifyAccessToken).toHaveBeenCalledWith("header-token");
    expect(req.user).toEqual({
      userId: "user-2",
      email: "bob@example.com",
    });
    expect(next).toHaveBeenCalledWith();
  });

  it("passes UnauthorizedError to next() when no token is provided", () => {
    const { middleware, tokenService, res, next } = createMocks();
    const req = {
      cookies: {},
      headers: {},
    } as unknown as Request;

    middleware(req, res, next as unknown as NextFunction);

    expect(tokenService.verifyAccessToken).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it("forwards verification errors from tokenService to next()", () => {
    const { middleware, tokenService, res, next } = createMocks();
    const req = {
      cookies: { [ACCESS_COOKIE_NAME]: "bad-token" },
      headers: {},
    } as unknown as Request;
    const authError = new UnauthorizedError(
      "Invalid or expired authentication token",
    );

    vi.mocked(tokenService.verifyAccessToken).mockImplementation(() => {
      throw authError;
    });

    middleware(req, res, next as unknown as NextFunction);

    expect(next).toHaveBeenCalledWith(authError);
    expect(req.user).toBeUndefined();
  });
});
