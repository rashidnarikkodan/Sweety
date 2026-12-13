import { describe, expect, it, vi } from "vitest";
import type { IOtpService } from "../../../src/application/interfaces/otp-service.interface";
import type { ITokenService } from "../../../src/application/interfaces/token-service.interface";
import { VerifyOtpUseCase } from "../../../src/application/use-cases/auth/verify-otp.use-case";
import { EmailOtp } from "../../../src/domain/entities/email-otp.entity";
import { User } from "../../../src/domain/entities/user.entity";
import {
  BadRequestError,
  TooManyRequestsError,
} from "../../../src/domain/errors";
import type { IOtpRepository } from "../../../src/domain/interfaces/otp-repository.interface";
import type { IRefreshTokenRepository } from "../../../src/domain/interfaces/refresh-token-repository.interface";
import type { IUserRepository } from "../../../src/domain/interfaces/user-repository.interface";

const createMocks = () => {
  const userRepository: IUserRepository = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    markEmailVerified: vi.fn(),
  };

  const otpRepository: IOtpRepository = {
    create: vi.fn(),
    findLatestActiveByUserId: vi.fn(),
    incrementAttempts: vi.fn(),
    markConsumed: vi.fn(),
    invalidateAllForUser: vi.fn(),
  };

  const refreshTokenRepository: IRefreshTokenRepository = {
    create: vi.fn(),
    findByTokenHash: vi.fn(),
    revokeByTokenHash: vi.fn(),
    revokeAllForUser: vi.fn(),
  };

  const otpService: IOtpService = {
    generateOtp: vi.fn(),
    hashOtp: vi.fn(),
    verifyOtpHash: vi.fn(),
  };

  const tokenService: ITokenService = {
    signAccessToken: vi.fn(),
    verifyAccessToken: vi.fn(),
    signRefreshToken: vi.fn(),
    verifyRefreshToken: vi.fn(),
    hashToken: vi.fn(),
  };

  const useCase = new VerifyOtpUseCase(
    userRepository,
    otpRepository,
    refreshTokenRepository,
    otpService,
    tokenService,
    5,
  );

  return {
    useCase,
    userRepository,
    otpRepository,
    refreshTokenRepository,
    otpService,
    tokenService,
  };
};

describe("VerifyOtpUseCase", () => {
  const createUser = (isVerified = false) =>
    new User({
      id: "user-1",
      name: "Alice",
      email: "alice@example.com",
      password: "hashed-password",
      isVerified,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

  it("verifies OTP, marks user verified, consumes OTP, and issues tokens", async () => {
    const {
      useCase,
      userRepository,
      otpRepository,
      refreshTokenRepository,
      otpService,
      tokenService,
    } = createMocks();
    const unverifiedUser = createUser(false);
    const verifiedUser = createUser(true);
    const futureDate = new Date(Date.now() + 5 * 60 * 1000);
    const otpRecord = new EmailOtp({
      id: "otp-1",
      userId: "user-1",
      otpHash: "stored-hash",
      expiresAt: futureDate,
      attempts: 0,
      consumedAt: null,
      createdAt: new Date(),
    });

    vi.mocked(userRepository.findByEmail).mockResolvedValue(unverifiedUser);
    vi.mocked(otpRepository.findLatestActiveByUserId).mockResolvedValue(
      otpRecord,
    );
    vi.mocked(otpService.verifyOtpHash).mockReturnValue(true);
    vi.mocked(userRepository.markEmailVerified).mockResolvedValue(verifiedUser);
    vi.mocked(tokenService.signAccessToken).mockReturnValue("access-jwt");
    vi.mocked(tokenService.signRefreshToken).mockReturnValue({
      token: "refresh-jwt",
      expiresAt: futureDate,
    });
    vi.mocked(tokenService.hashToken).mockReturnValue("refresh-hash");

    const result = await useCase.execute({
      email: "Alice@Example.com",
      otp: " 123456 ",
    });

    expect(otpService.verifyOtpHash).toHaveBeenCalledWith(
      "123456",
      "stored-hash",
    );
    expect(otpRepository.markConsumed).toHaveBeenCalledWith("otp-1");
    expect(userRepository.markEmailVerified).toHaveBeenCalledWith("user-1");
    expect(refreshTokenRepository.create).toHaveBeenCalled();
    expect(result).toEqual({
      user: verifiedUser.toJSON(),
      accessToken: "access-jwt",
      refreshToken: "refresh-jwt",
    });
  });

  it("increments attempts and throws BadRequestError on wrong OTP", async () => {
    const { useCase, userRepository, otpRepository, otpService } =
      createMocks();
    const user = createUser(false);
    const otpRecord = new EmailOtp({
      id: "otp-1",
      userId: "user-1",
      otpHash: "stored-hash",
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      attempts: 1,
      consumedAt: null,
      createdAt: new Date(),
    });

    vi.mocked(userRepository.findByEmail).mockResolvedValue(user);
    vi.mocked(otpRepository.findLatestActiveByUserId).mockResolvedValue(
      otpRecord,
    );
    vi.mocked(otpService.verifyOtpHash).mockReturnValue(false);

    await expect(
      useCase.execute({ email: "alice@example.com", otp: "000000" }),
    ).rejects.toThrow(BadRequestError);
    expect(otpRepository.incrementAttempts).toHaveBeenCalledWith("otp-1");
    expect(otpRepository.markConsumed).not.toHaveBeenCalled();
  });

  it("throws BadRequestError for expired OTP and TooManyRequestsError when max attempts exceeded", async () => {
    const { useCase, userRepository, otpRepository } = createMocks();
    const user = createUser(false);

    vi.mocked(userRepository.findByEmail).mockResolvedValue(user);
    vi.mocked(otpRepository.findLatestActiveByUserId).mockResolvedValueOnce(
      new EmailOtp({
        id: "otp-expired",
        userId: "user-1",
        otpHash: "hash",
        expiresAt: new Date(Date.now() - 1000),
        attempts: 0,
        consumedAt: null,
        createdAt: new Date(),
      }),
    );

    await expect(
      useCase.execute({ email: "alice@example.com", otp: "123456" }),
    ).rejects.toThrow(BadRequestError);

    vi.mocked(otpRepository.findLatestActiveByUserId).mockResolvedValueOnce(
      new EmailOtp({
        id: "otp-locked",
        userId: "user-1",
        otpHash: "hash",
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        attempts: 5,
        consumedAt: null,
        createdAt: new Date(),
      }),
    );

    await expect(
      useCase.execute({ email: "alice@example.com", otp: "123456" }),
    ).rejects.toThrow(TooManyRequestsError);
  });

  it("throws BadRequestError if user is missing or already verified", async () => {
    const { useCase, userRepository } = createMocks();

    vi.mocked(userRepository.findByEmail).mockResolvedValueOnce(null);
    await expect(
      useCase.execute({ email: "missing@example.com", otp: "123456" }),
    ).rejects.toThrow(BadRequestError);

    vi.mocked(userRepository.findByEmail).mockResolvedValueOnce(
      createUser(true),
    );
    await expect(
      useCase.execute({ email: "alice@example.com", otp: "123456" }),
    ).rejects.toThrow(BadRequestError);
  });
});
