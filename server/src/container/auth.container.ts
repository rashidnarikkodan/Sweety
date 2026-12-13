import type { RequestHandler } from "express";
import type { IEmailService } from "../application/interfaces/email-service.interface";
import type { IOtpService } from "../application/interfaces/otp-service.interface";
import type { IPasswordHasher } from "../application/interfaces/password-hasher.interface";
import type { ITokenService } from "../application/interfaces/token-service.interface";
import { GetCurrentUserUseCase } from "../application/use-cases/auth/get-current-user.use-case";
import { LoginUserUseCase } from "../application/use-cases/auth/login-user.use-case";
import { LogoutUserUseCase } from "../application/use-cases/auth/logout-user.use-case";
import { RefreshTokenUseCase } from "../application/use-cases/auth/refresh-token.use-case";
import { RegisterUserUseCase } from "../application/use-cases/auth/register-user.use-case";
import { ResendOtpUseCase } from "../application/use-cases/auth/resend-otp.use-case";
import { VerifyOtpUseCase } from "../application/use-cases/auth/verify-otp.use-case";
import type { IOtpRepository } from "../domain/interfaces/otp-repository.interface";
import type { IRefreshTokenRepository } from "../domain/interfaces/refresh-token-repository.interface";
import type { IUserRepository } from "../domain/interfaces/user-repository.interface";
import { PgRefreshTokenRepository } from "../infrastructure/repositories/pg-refresh-token.repository";
import { PgUserRepository } from "../infrastructure/repositories/pg-user.repository";
import { RedisOtpRepository } from "../infrastructure/repositories/redis-otp.repository";
import { BcryptPasswordHasher } from "../infrastructure/services/bcrypt-password-hasher.service";
import { CryptoOtpService } from "../infrastructure/services/crypto-otp.service";
import { JwtTokenService } from "../infrastructure/services/jwt-token.service";
import { NodemailerEmailService } from "../infrastructure/services/nodemailer-email.service";
import { AuthController } from "../presentation/controllers/auth.controller";
import { createAuthMiddleware } from "../presentation/middlewares/auth.middleware";
import { createAuthRateLimiter } from "../presentation/middlewares/rate-limit.middleware";
import { createAuthRouter } from "../presentation/routers/auth.routes";
import { pool } from "../shared/config/db.config";
import { env } from "../shared/config/env";
import { redisClient } from "../shared/config/redis.config";

export interface AuthModuleOptions {
  userRepository?: IUserRepository;
  otpRepository?: IOtpRepository;
  refreshTokenRepository?: IRefreshTokenRepository;
  passwordHasher?: IPasswordHasher;
  otpService?: IOtpService;
  emailService?: IEmailService;
  tokenService?: ITokenService;
  isProduction?: boolean;
  otpCooldownMs?: number;
  authRateLimiter?: RequestHandler;
}

/**
 * Composition root for the authentication module.
 */
export function createAuthModule(options: AuthModuleOptions = {}) {
  const userRepository = options.userRepository ?? new PgUserRepository(pool);
  const otpRepository =
    options.otpRepository ?? new RedisOtpRepository(redisClient);
  const refreshTokenRepository =
    options.refreshTokenRepository ?? new PgRefreshTokenRepository(pool);
  const passwordHasher = options.passwordHasher ?? new BcryptPasswordHasher();
  const otpService = options.otpService ?? new CryptoOtpService();
  const emailService =
    options.emailService ??
    new NodemailerEmailService({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
      from: env.SMTP_FROM,
      nodeEnv: env.NODE_ENV,
    });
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
    otpRepository,
    passwordHasher,
    otpService,
    emailService,
    env.OTP_EXPIRES_MINUTES,
  );
  const verifyOtpUseCase = new VerifyOtpUseCase(
    userRepository,
    otpRepository,
    refreshTokenRepository,
    otpService,
    tokenService,
  );
  const resendOtpUseCase = new ResendOtpUseCase(
    userRepository,
    otpRepository,
    otpService,
    emailService,
    env.OTP_EXPIRES_MINUTES,
    options.otpCooldownMs,
  );
  const loginUserUseCase = new LoginUserUseCase(
    userRepository,
    refreshTokenRepository,
    passwordHasher,
    tokenService,
    otpRepository,
    otpService,
    emailService,
    env.OTP_EXPIRES_MINUTES,
    options.otpCooldownMs,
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
    verifyOtpUseCase,
    resendOtpUseCase,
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
    otpService,
    emailService,
    userRepository,
    otpRepository,
    refreshTokenRepository,
  };
}
