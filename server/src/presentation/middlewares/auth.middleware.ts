import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ITokenService } from "../../application/interfaces/token-service.interface";
import { UnauthorizedError } from "../../domain/errors";
import { ACCESS_COOKIE_NAME } from "../../shared/constants/auth.constants";

export interface AuthenticatedUser {
  userId: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

const extractToken = (req: Request): string | null => {
  const cookieToken = req.cookies?.[ACCESS_COOKIE_NAME];
  if (typeof cookieToken === "string" && cookieToken.trim().length > 0) {
    return cookieToken.trim();
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const bearerToken = authHeader.slice(7).trim();
    return bearerToken.length > 0 ? bearerToken : null;
  }

  return null;
};

/**
 * Creates Express middleware that verifies the access JWT and populates req.user.
 */
export function createAuthMiddleware(
  tokenService: ITokenService,
): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const token = extractToken(req);

    if (!token) {
      next(new UnauthorizedError("Authentication required"));
      return;
    }

    try {
      const payload = tokenService.verifyAccessToken(token);
      req.user = {
        userId: payload.userId,
        email: payload.email,
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}
