import { describe, expect, it, vi } from "vitest";
import type { IEmailService } from "../../../src/application/interfaces/email-service.interface";
import type { IOtpService } from "../../../src/application/interfaces/otp-service.interface";
import type { IPasswordHasher } from "../../../src/application/interfaces/password-hasher.interface";
import { RegisterUserUseCase } from "../../../src/application/use-cases/auth/register-user.use-case";
import { User } from "../../../src/domain/entities/user.entity";
import { BadRequestError, ConflictError } from "../../../src/domain/errors";
import type { IOtpRepository } from "../../../src/domain/interfaces/otp-repository.interface";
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

  const passwordHasher: IPasswordHasher = {
    hash: vi.fn(),
    compare: vi.fn(),
  };

  const otpService: IOtpService = {
    generateOtp: vi.fn(),
    hashOtp: vi.fn(),
    verifyOtpHash: vi.fn(),
  };

  const emailService: IEmailService = {
    sendOtpEmail: vi.fn(),
  };

  const useCase = new RegisterUserUseCase(
    userRepository,
    otpRepository,
    passwordHasher,
    otpService,
    emailService,
    10,
  );

  return {
    useCase,
    userRepository,
    otpRepository,
    passwordHasher,
    otpService,
    emailService,
  };
};

describe("RegisterUserUseCase", () => {
  it("registers an unverified user, hashes password, and sends OTP email", async () => {
    const {
      useCase,
      userRepository,
      otpRepository,
      passwordHasher,
      otpService,
      emailService,
    } = createMocks();
    const now = new Date();
    const createdUser = new User({
      id: "user-1",
      name: "Alice",
      email: "alice@example.com",
      password: "hashed-password",
      isVerified: false,
      createdAt: now,
      updatedAt: now,
    });

    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);
    vi.mocked(passwordHasher.hash).mockResolvedValue("hashed-password");
    vi.mocked(userRepository.create).mockResolvedValue(createdUser);
    vi.mocked(otpService.generateOtp).mockReturnValue("123456");
    vi.mocked(otpService.hashOtp).mockReturnValue("otp-hash");

    const result = await useCase.execute({
      name: "  Alice  ",
      email: "  Alice@Example.com ",
      password: "Password123!",
    });

    expect(userRepository.findByEmail).toHaveBeenCalledWith(
      "alice@example.com",
    );
    expect(passwordHasher.hash).toHaveBeenCalledWith("Password123!");
    expect(userRepository.create).toHaveBeenCalledWith({
      name: "Alice",
      email: "alice@example.com",
      password: "hashed-password",
      isVerified: false,
    });
    expect(otpRepository.invalidateAllForUser).toHaveBeenCalledWith("user-1");
    expect(otpRepository.create).toHaveBeenCalledWith({
      userId: "user-1",
      otpHash: "otp-hash",
      expiresAt: expect.any(Date),
    });
    expect(emailService.sendOtpEmail).toHaveBeenCalledWith({
      to: "alice@example.com",
      name: "Alice",
      otp: "123456",
      expiresInMinutes: 10,
    });
    expect(result).toEqual({
      user: createdUser.toJSON(),
      requiresVerification: true,
    });
    expect("password" in result.user).toBe(false);
  });

  it("throws BadRequestError when name is blank", async () => {
    const { useCase, userRepository } = createMocks();

    await expect(
      useCase.execute({
        name: "   ",
        email: "alice@example.com",
        password: "Password123!",
      }),
    ).rejects.toThrow(BadRequestError);
    expect(userRepository.findByEmail).not.toHaveBeenCalled();
  });

  it("throws BadRequestError when email is invalid", async () => {
    const { useCase, userRepository } = createMocks();

    await expect(
      useCase.execute({
        name: "Alice",
        email: "invalid-email",
        password: "Password123!",
      }),
    ).rejects.toThrow(BadRequestError);
    expect(userRepository.findByEmail).not.toHaveBeenCalled();
  });

  it("throws ConflictError when email is already registered", async () => {
    const {
      useCase,
      userRepository,
      passwordHasher,
      otpRepository,
      emailService,
    } = createMocks();
    const now = new Date();
    const existing = new User({
      id: "user-1",
      name: "Alice",
      email: "alice@example.com",
      password: "hashed-password",
      isVerified: true,
      createdAt: now,
      updatedAt: now,
    });

    vi.mocked(userRepository.findByEmail).mockResolvedValue(existing);

    await expect(
      useCase.execute({
        name: "Alice",
        email: "ALICE@example.com",
        password: "Password123!",
      }),
    ).rejects.toThrow(ConflictError);
    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(userRepository.create).not.toHaveBeenCalled();
    expect(otpRepository.create).not.toHaveBeenCalled();
    expect(emailService.sendOtpEmail).not.toHaveBeenCalled();
  });
});
