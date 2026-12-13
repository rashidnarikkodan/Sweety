import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import type {
  IGetCurrentUserUseCase,
  ILoginUserUseCase,
  ILogoutUserUseCase,
  IRefreshTokenUseCase,
  IRegisterUserUseCase,
  IResendOtpUseCase,
  IVerifyOtpUseCase,
} from "../../../src/application/interfaces/auth-use-cases.interface";
import { ConflictError, UnauthorizedError } from "../../../src/domain/errors";
import { AuthController } from "../../../src/presentation/controllers/auth.controller";
import {
  ACCESS_COOKIE_MAX_AGE_MS,
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_MAX_AGE_MS,
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_PATH,
} from "../../../src/shared/constants/auth.constants";

const createMocks = (isProduction = false) => {
  const registerUseCase: IRegisterUserUseCase = { execute: vi.fn() };
  const verifyOtpUseCase: IVerifyOtpUseCase = { execute: vi.fn() };
  const resendOtpUseCase: IResendOtpUseCase = { execute: vi.fn() };
  const loginUseCase: ILoginUserUseCase = { execute: vi.fn() };
  const getCurrentUserUseCase: IGetCurrentUserUseCase = { execute: vi.fn() };
  const refreshTokenUseCase: IRefreshTokenUseCase = { execute: vi.fn() };
  const logoutUserUseCase: ILogoutUserUseCase = { execute: vi.fn() };

  const controller = new AuthController(
    registerUseCase,
    verifyOtpUseCase,
    resendOtpUseCase,
    loginUseCase,
    getCurrentUserUseCase,
    refreshTokenUseCase,
    logoutUserUseCase,
    isProduction,
  );

  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const cookie = vi.fn();
  const clearCookie = vi.fn();
  const res = { status, json, cookie, clearCookie } as unknown as Response;
  const next = vi.fn();

  return {
    controller,
    registerUseCase,
    verifyOtpUseCase,
    resendOtpUseCase,
    loginUseCase,
    getCurrentUserUseCase,
    refreshTokenUseCase,
    logoutUserUseCase,
    res,
    status,
    json,
    cookie,
    clearCookie,
    next,
  };
};

describe("AuthController", () => {
  const unverifiedUser = {
    id: "user-1",
    name: "Alice",
    email: "alice@example.com",
    isVerified: false,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  };

  const verifiedUser = {
    ...unverifiedUser,
    isVerified: true,
  };

  it("register returns 201 with requiresVerification without setting cookies", async () => {
    const { controller, registerUseCase, res, status, json, cookie, next } =
      createMocks(true);
    const req = {
      body: {
        name: "Alice",
        email: "alice@example.com",
        password: "Password123!",
      },
    } as Request;

    vi.mocked(registerUseCase.execute).mockResolvedValue({
      user: unverifiedUser,
      requiresVerification: true,
    });

    await controller.register(req, res, next as unknown as NextFunction);

    expect(cookie).not.toHaveBeenCalled();
    expect(status).toHaveBeenCalledWith(201);
    expect(json).toHaveBeenCalledWith({
      success: true,
      data: { user: unverifiedUser, requiresVerification: true },
      message:
        "Registration successful. Please verify your email with the OTP sent to your inbox.",
    });
    expect(next).not.toHaveBeenCalled();
  });

  it("verifyOtp sets HTTP-only cookies and returns 200 with verified user", async () => {
    const { controller, verifyOtpUseCase, res, status, json, cookie, next } =
      createMocks(true);
    const req = {
      body: { email: "alice@example.com", otp: "123456" },
    } as Request;

    vi.mocked(verifyOtpUseCase.execute).mockResolvedValue({
      user: verifiedUser,
      accessToken: "access-jwt",
      refreshToken: "refresh-jwt",
    });

    await controller.verifyOtp(req, res, next as unknown as NextFunction);

    expect(cookie).toHaveBeenCalledWith(ACCESS_COOKIE_NAME, "access-jwt", {
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
      maxAge: ACCESS_COOKIE_MAX_AGE_MS,
    });
    expect(cookie).toHaveBeenCalledWith(REFRESH_COOKIE_NAME, "refresh-jwt", {
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: REFRESH_COOKIE_PATH,
      maxAge: REFRESH_COOKIE_MAX_AGE_MS,
    });
    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({
      success: true,
      data: { user: verifiedUser },
      message: "Email verified successfully",
    });
  });

  it("resendOtp invokes ResendOtpUseCase and returns 200", async () => {
    const { controller, resendOtpUseCase, res, status, json, next } =
      createMocks();
    const req = { body: { email: "alice@example.com" } } as Request;

    await controller.resendOtp(req, res, next as unknown as NextFunction);

    expect(resendOtpUseCase.execute).toHaveBeenCalledWith({
      email: "alice@example.com",
    });
    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({
      success: true,
      data: null,
      message:
        "If an unverified account exists, a new verification code has been sent.",
    });
  });

  it("register forwards use-case errors to next()", async () => {
    const { controller, registerUseCase, res, next } = createMocks();
    const req = { body: {} } as Request;
    const error = new ConflictError("Email is already registered");

    vi.mocked(registerUseCase.execute).mockRejectedValue(error);

    await controller.register(req, res, next as unknown as NextFunction);

    expect(next).toHaveBeenCalledWith(error);
  });

  it("login sets access and refresh cookies and returns 200", async () => {
    const { controller, loginUseCase, res, status, json, cookie } =
      createMocks(false);
    const req = {
      body: { email: "alice@example.com", password: "Password123!" },
    } as Request;

    vi.mocked(loginUseCase.execute).mockResolvedValue({
      user: verifiedUser,
      accessToken: "access-jwt",
      refreshToken: "refresh-jwt",
    });

    await controller.login(req, res, vi.fn() as unknown as NextFunction);

    expect(cookie).toHaveBeenCalledWith(ACCESS_COOKIE_NAME, "access-jwt", {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: "/",
      maxAge: ACCESS_COOKIE_MAX_AGE_MS,
    });
    expect(cookie).toHaveBeenCalledWith(REFRESH_COOKIE_NAME, "refresh-jwt", {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      path: REFRESH_COOKIE_PATH,
      maxAge: REFRESH_COOKIE_MAX_AGE_MS,
    });
    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({
      success: true,
      data: { user: verifiedUser },
      message: "Login successful",
    });
  });

  it("refresh rotates access and refresh cookies and rejects missing refresh token", async () => {
    const { controller, refreshTokenUseCase, res, cookie, status, json, next } =
      createMocks(false);

    vi.mocked(refreshTokenUseCase.execute).mockResolvedValue({
      accessToken: "new-access-jwt",
      refreshToken: "new-refresh-jwt",
    });

    await controller.refresh(
      {
        cookies: { [REFRESH_COOKIE_NAME]: "old-refresh-jwt" },
      } as unknown as Request,
      res,
      next as unknown as NextFunction,
    );

    expect(refreshTokenUseCase.execute).toHaveBeenCalledWith("old-refresh-jwt");
    expect(cookie).toHaveBeenCalledWith(
      ACCESS_COOKIE_NAME,
      "new-access-jwt",
      expect.objectContaining({ httpOnly: true, path: "/" }),
    );
    expect(cookie).toHaveBeenCalledWith(
      REFRESH_COOKIE_NAME,
      "new-refresh-jwt",
      expect.objectContaining({ httpOnly: true, path: REFRESH_COOKIE_PATH }),
    );
    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({
      success: true,
      data: null,
      message: "Tokens refreshed successfully",
    });

    await controller.refresh(
      { cookies: {}, body: {} } as unknown as Request,
      res,
      next as unknown as NextFunction,
    );
    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });

  it("logout revokes refresh token and clears both auth cookies", async () => {
    const {
      controller,
      logoutUserUseCase,
      res,
      clearCookie,
      status,
      json,
      next,
    } = createMocks(true);

    await controller.logout(
      {
        cookies: { [REFRESH_COOKIE_NAME]: "refresh-jwt" },
      } as unknown as Request,
      res,
      next as unknown as NextFunction,
    );

    expect(logoutUserUseCase.execute).toHaveBeenCalledWith("refresh-jwt");
    expect(clearCookie).toHaveBeenCalledWith(ACCESS_COOKIE_NAME, {
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: "/",
    });
    expect(clearCookie).toHaveBeenCalledWith(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      path: REFRESH_COOKIE_PATH,
    });
    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({
      success: true,
      data: null,
      message: "Logged out successfully",
    });
  });

  it("me returns 200 with current user and forwards UnauthorizedError when req.user is missing", async () => {
    const { controller, getCurrentUserUseCase, res, status, json, next } =
      createMocks();

    vi.mocked(getCurrentUserUseCase.execute).mockResolvedValue(verifiedUser);
    await controller.me(
      { user: { userId: "user-1", email: "alice@example.com" } } as Request,
      res,
      next as unknown as NextFunction,
    );

    expect(getCurrentUserUseCase.execute).toHaveBeenCalledWith("user-1");
    expect(status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({
      success: true,
      data: { user: verifiedUser },
      message: "Authenticated user retrieved successfully",
    });

    await controller.me({} as Request, res, next as unknown as NextFunction);
    expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
  });
});
