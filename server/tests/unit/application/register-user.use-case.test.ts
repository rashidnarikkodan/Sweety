import { describe, expect, it, vi } from "vitest";
import type { IPasswordHasher } from "../../../src/application/interfaces/password-hasher.interface";
import type { ITokenService } from "../../../src/application/interfaces/token-service.interface";
import { RegisterUserUseCase } from "../../../src/application/use-cases/auth/register-user.use-case";
import { User } from "../../../src/domain/entities/user.entity";
import { BadRequestError, ConflictError } from "../../../src/domain/errors";
import type { IRefreshTokenRepository } from "../../../src/domain/interfaces/refresh-token-repository.interface";
import type { IUserRepository } from "../../../src/domain/interfaces/user-repository.interface";

const createMocks = () => {
  const userRepository: IUserRepository = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
  };

  const refreshTokenRepository: IRefreshTokenRepository = {
    create: vi.fn(),
    findByTokenHash: vi.fn(),
    revokeByTokenHash: vi.fn(),
    revokeAllForUser: vi.fn(),
  };

  const passwordHasher: IPasswordHasher = {
    hash: vi.fn(),
    compare: vi.fn(),
  };

  const tokenService: ITokenService = {
    signAccessToken: vi.fn(),
    verifyAccessToken: vi.fn(),
    signRefreshToken: vi.fn(),
    verifyRefreshToken: vi.fn(),
    hashToken: vi.fn(),
  };

  const useCase = new RegisterUserUseCase(
    userRepository,
    refreshTokenRepository,
    passwordHasher,
    tokenService,
  );

  return {
    useCase,
    userRepository,
    refreshTokenRepository,
    passwordHasher,
    tokenService,
  };
};

describe("RegisterUserUseCase", () => {
  it("registers a user, stores hashed refresh token, and returns token pair", async () => {
    const {
      useCase,
      userRepository,
      refreshTokenRepository,
      passwordHasher,
      tokenService,
    } = createMocks();
    const now = new Date();
    const expiresAt = new Date("2026-01-08T00:00:00.000Z");
    const createdUser = new User({
      id: "user-1",
      name: "Alice",
      email: "alice@example.com",
      password: "hashed-password",
      createdAt: now,
      updatedAt: now,
    });

    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);
    vi.mocked(passwordHasher.hash).mockResolvedValue("hashed-password");
    vi.mocked(userRepository.create).mockResolvedValue(createdUser);
    vi.mocked(tokenService.signAccessToken).mockReturnValue("access-jwt");
    vi.mocked(tokenService.signRefreshToken).mockReturnValue({
      token: "refresh-jwt",
      expiresAt,
    });
    vi.mocked(tokenService.hashToken).mockReturnValue("refresh-hash");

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
    });
    expect(refreshTokenRepository.create).toHaveBeenCalledWith({
      userId: "user-1",
      tokenHash: "refresh-hash",
      expiresAt,
    });
    expect(result).toEqual({
      user: createdUser.toJSON(),
      accessToken: "access-jwt",
      refreshToken: "refresh-jwt",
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
      refreshTokenRepository,
      passwordHasher,
      tokenService,
    } = createMocks();
    const now = new Date();
    const existing = new User({
      id: "user-1",
      name: "Alice",
      email: "alice@example.com",
      password: "hashed-password",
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
    expect(refreshTokenRepository.create).not.toHaveBeenCalled();
    expect(tokenService.signAccessToken).not.toHaveBeenCalled();
  });
});
