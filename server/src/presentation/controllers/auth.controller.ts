import type { CookieOptions, NextFunction, Request, Response } from "express";
import type {
  IGetCurrentUserUseCase,
  ILoginUserUseCase,
  ILogoutUserUseCase,
  IRefreshTokenUseCase,
  IRegisterUserUseCase,
  IResendOtpUseCase,
  IVerifyOtpUseCase,
} from "../../application/interfaces/auth-use-cases.interface";
import { UnauthorizedError } from "../../domain/errors";
import {
  ACCESS_COOKIE_MAX_AGE_MS,
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_MAX_AGE_MS,
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_PATH,
} from "../../shared/constants/auth.constants";
import { success } from "../../shared/utils/success";

/**
 * Handles HTTP requests for user authentication endpoints.
 */
export class AuthController {
  constructor(
    private readonly registerUserUseCase: IRegisterUserUseCase,
    private readonly verifyOtpUseCase: IVerifyOtpUseCase,
    private readonly resendOtpUseCase: IResendOtpUseCase,
    private readonly loginUserUseCase: ILoginUserUseCase,
    private readonly getCurrentUserUseCase: IGetCurrentUserUseCase,
    private readonly refreshTokenUseCase: IRefreshTokenUseCase,
    private readonly logoutUserUseCase: ILogoutUserUseCase,
    private readonly isProduction: boolean = false,
  ) {}

  register = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const result = await this.registerUserUseCase.execute(req.body);
      success(
        res,
        result,
        201,
        "Registration successful. Please verify your email with the OTP sent to your inbox.",
      );
    } catch (error) {
      next(error);
    }
  };

  verifyOtp = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const result = await this.verifyOtpUseCase.execute(req.body);
      this.setAuthCookies(res, result.accessToken, result.refreshToken);
      success(res, { user: result.user }, 200, "Email verified successfully");
    } catch (error) {
      next(error);
    }
  };

  resendOtp = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      await this.resendOtpUseCase.execute(req.body);
      success(
        res,
        null,
        200,
        "If an unverified account exists, a new verification code has been sent.",
      );
    } catch (error) {
      next(error);
    }
  };

  login = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const result = await this.loginUserUseCase.execute(req.body);
      this.setAuthCookies(res, result.accessToken, result.refreshToken);
      success(res, { user: result.user }, 200, "Login successful");
    } catch (error) {
      next(error);
    }
  };

  refresh = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const refreshToken = this.extractRefreshToken(req);
      if (!refreshToken) {
        throw new UnauthorizedError("Refresh token is required");
      }

      const tokens = await this.refreshTokenUseCase.execute(refreshToken);
      this.setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
      success(res, null, 200, "Tokens refreshed successfully");
    } catch (error) {
      next(error);
    }
  };

  logout = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const refreshToken = this.extractRefreshToken(req);
      await this.logoutUserUseCase.execute(refreshToken ?? undefined);
      this.clearAuthCookies(res);
      success(res, null, 200, "Logged out successfully");
    } catch (error) {
      next(error);
    }
  };

  me = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = req.user?.userId;
      if (!userId) {
        throw new UnauthorizedError("Authentication required");
      }

      const user = await this.getCurrentUserUseCase.execute(userId);
      success(res, { user }, 200, "Authenticated user retrieved successfully");
    } catch (error) {
      next(error);
    }
  };

  private extractRefreshToken(req: Request): string | null {
    const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME];
    if (typeof cookieToken === "string" && cookieToken.trim().length > 0) {
      return cookieToken.trim();
    }

    const bodyToken = req.body?.refreshToken;
    if (typeof bodyToken === "string" && bodyToken.trim().length > 0) {
      return bodyToken.trim();
    }

    return null;
  }

  private getAccessCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: "lax",
      secure: this.isProduction,
      path: "/",
    };
  }

  private getRefreshCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      sameSite: "lax",
      secure: this.isProduction,
      path: REFRESH_COOKIE_PATH,
    };
  }

  private setAuthCookies(
    res: Response,
    accessToken: string,
    refreshToken: string,
  ): void {
    res.cookie(ACCESS_COOKIE_NAME, accessToken, {
      ...this.getAccessCookieOptions(),
      maxAge: ACCESS_COOKIE_MAX_AGE_MS,
    });
    res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
      ...this.getRefreshCookieOptions(),
      maxAge: REFRESH_COOKIE_MAX_AGE_MS,
    });
  }

  private clearAuthCookies(res: Response): void {
    res.clearCookie(ACCESS_COOKIE_NAME, this.getAccessCookieOptions());
    res.clearCookie(REFRESH_COOKIE_NAME, this.getRefreshCookieOptions());
  }
}
