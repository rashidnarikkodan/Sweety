import type { RequestHandler } from "express";
import type { IPasswordHasher } from "../application/interfaces/password-hasher.interface";
import type { ITokenService } from "../application/interfaces/token-service.interface";
import { GetCurrentUserUseCase } from "../application/use-cases/auth/get-current-user.use-case";
import { LoginUserUseCase } from "../application/use-cases/auth/login-user.use-case";
import { LogoutUserUseCase } from "../application/use-cases/auth/logout-user.use-case";
import { RefreshTokenUseCase } from "../application/use-cases/auth/refresh-token.use-case";
import { RegisterUserUseCase } from "../application/use-cases/auth/register-user.use-case";
import type { IRefreshTokenRepository } from "../domain/interfaces/refresh-token-repository.interface";
import type { IUserRepository } from "../domain/interfaces/user-repository.interface";
import { PgRefreshTokenRepository } from "../infrastructure/repositories/pg-refresh-token.repository";
import { PgUserRepository } from "../infrastructure/repositories/pg-user.repository";
import { BcryptPasswordHasher } from "../infrastructure/services/bcrypt-password-hasher.service";
import { JwtTokenService } from "../infrastructure/services/jwt-token.service";
import { AuthController } from "../presentation/controllers/auth.controller";
import { createAuthMiddleware } from "../presentation/middlewares/auth.middleware";
import { createAuthRateLimiter } from "../presentation/middlewares/rate-limit.middleware";
import { createAuthRouter } from "../presentation/routers/auth.routes";
import { pool } from "../shared/config/db.config";
import { env } from "../shared/config/env";

export interface AuthModuleOptions {
  userRepository?: IUserRepository;
  refreshTokenRepository?: IRefreshTokenRepository;
  passwordHasher?: IPasswordHasher;
  tokenService?: ITokenService;
  isProduction?: boolean;
  authRateLimiter?: RequestHandler;
}

/**
 * Composition root for the authentication module.
 */
export function createAuthModule(options: AuthModuleOptions = {}) {
  const userRepository = options.userRepository ?? new PgUserRepository(pool);
  const refreshTokenRepository =
    options.refreshTokenRepository ?? new PgRefreshTokenRepository(pool);
  const passwordHasher = options.passwordHasher ?? new BcryptPasswordHasher();
  const tokenService =
    options.tokenService ??
    new JwtTokenService(
      env.JWT_SECRET,
      env.JWT_ACCESS_EXPIRES_IN,
      env.JWT_REFRESH_SECRET,
      env.JWT_REFRESH_EXPIRES_IN,
    );

  const registerUserUseCase = new RegisterUserUseCase(
    userRepository,
    refreshTokenRepository,
    passwordHasher,
    tokenService,
  );
  const loginUserUseCase = new LoginUserUseCase(
    userRepository,
    refreshTokenRepository,
    passwordHasher,
    tokenService,
  );
  const getCurrentUserUseCase = new GetCurrentUserUseCase(userRepository);
  const refreshTokenUseCase = new RefreshTokenUseCase(
    userRepository,
    refreshTokenRepository,
    tokenService,
  );
  const logoutUserUseCase = new LogoutUserUseCase(
    refreshTokenRepository,
    tokenService,
  );

  const authController = new AuthController(
    registerUserUseCase,
    loginUserUseCase,
    getCurrentUserUseCase,
    refreshTokenUseCase,
    logoutUserUseCase,
    options.isProduction ?? env.NODE_ENV === "production",
  );

  const authMiddleware = createAuthMiddleware(tokenService);
  const authRateLimiter = options.authRateLimiter ?? createAuthRateLimiter();
  const authRouter = createAuthRouter(
    authController,
    authMiddleware,
    authRateLimiter,
  );

  return {
    authRouter,
    authMiddleware,
    authController,
    tokenService,
    passwordHasher,
    userRepository,
    refreshTokenRepository,
  };
}
