import { describe, expect, it, vi } from "vitest";
import type { IEmailService } from "../../../src/application/interfaces/email-service.interface";
import type { IOtpService } from "../../../src/application/interfaces/otp-service.interface";
import { ResendOtpUseCase } from "../../../src/application/use-cases/auth/resend-otp.use-case";
import { EmailOtp } from "../../../src/domain/entities/email-otp.entity";
import { User } from "../../../src/domain/entities/user.entity";
import {
  BadRequestError,
  TooManyRequestsError,
} from "../../../src/domain/errors";
import type { IOtpRepository } from "../../../src/domain/interfaces/otp-repository.interface";
import type { IUserRepository } from "../../../src/domain/interfaces/user-repository.interface";

const createMocks = (cooldownMs = 60_000) => {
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

  const otpService: IOtpService = {
    generateOtp: vi.fn(),
    hashOtp: vi.fn(),
    verifyOtpHash: vi.fn(),
  };

  const emailService: IEmailService = {
    sendOtpEmail: vi.fn(),
  };

  const useCase = new ResendOtpUseCase(
    userRepository,
    otpRepository,
    otpService,
    emailService,
    10,
    cooldownMs,
  );

  return { useCase, userRepository, otpRepository, otpService, emailService };
};

describe("ResendOtpUseCase", () => {
  it("invalidates previous OTPs, creates a new OTP, and sends email", async () => {
    const { useCase, userRepository, otpRepository, otpService, emailService } =
      createMocks();
    const user = new User({
      id: "user-1",
      name: "Alice",
      email: "alice@example.com",
      password: "hashed-password",
      isVerified: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    vi.mocked(userRepository.findByEmail).mockResolvedValue(user);
    vi.mocked(otpRepository.findLatestActiveByUserId).mockResolvedValue(null);
    vi.mocked(otpService.generateOtp).mockReturnValue("654321");
    vi.mocked(otpService.hashOtp).mockReturnValue("new-otp-hash");

    await useCase.execute({ email: "ALICE@example.com" });

    expect(otpRepository.invalidateAllForUser).toHaveBeenCalledWith("user-1");
    expect(otpRepository.create).toHaveBeenCalledWith({
      userId: "user-1",
      otpHash: "new-otp-hash",
      expiresAt: expect.any(Date),
    });
    expect(emailService.sendOtpEmail).toHaveBeenCalledWith({
      to: "alice@example.com",
      name: "Alice",
      otp: "654321",
      expiresInMinutes: 10,
    });
  });

  it("enforces resend cooldown with TooManyRequestsError", async () => {
    const { useCase, userRepository, otpRepository, emailService } =
      createMocks(60_000);
    const user = new User({
      id: "user-1",
      name: "Alice",
      email: "alice@example.com",
      password: "hashed-password",
      isVerified: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    vi.mocked(userRepository.findByEmail).mockResolvedValue(user);
    vi.mocked(otpRepository.findLatestActiveByUserId).mockResolvedValue(
      new EmailOtp({
        id: "otp-1",
        userId: "user-1",
        otpHash: "hash",
        expiresAt: new Date(Date.now() + 60_000),
        attempts: 0,
        consumedAt: null,
        createdAt: new Date(),
      }),
    );

    await expect(
      useCase.execute({ email: "alice@example.com" }),
    ).rejects.toThrow(TooManyRequestsError);
    expect(emailService.sendOtpEmail).not.toHaveBeenCalled();
  });

  it("returns silently for unknown emails and rejects already verified users", async () => {
    const { useCase, userRepository, emailService } = createMocks();

    vi.mocked(userRepository.findByEmail).mockResolvedValueOnce(null);
    await expect(
      useCase.execute({ email: "unknown@example.com" }),
    ).resolves.toBeUndefined();
    expect(emailService.sendOtpEmail).not.toHaveBeenCalled();

    vi.mocked(userRepository.findByEmail).mockResolvedValueOnce(
      new User({
        id: "user-1",
        name: "Alice",
        email: "alice@example.com",
        password: "hashed-password",
        isVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );

    await expect(
      useCase.execute({ email: "alice@example.com" }),
    ).rejects.toThrow(BadRequestError);
  });
});
