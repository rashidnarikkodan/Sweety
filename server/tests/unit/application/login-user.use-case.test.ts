import { describe, expect, it, vi } from "vitest";
import type { IPasswordHasher } from "../../../src/application/interfaces/password-hasher.interface";
import type { ITokenService } from "../../../src/application/interfaces/token-service.interface";
import { LoginUserUseCase } from "../../../src/application/use-cases/auth/login-user.use-case";
import { User } from "../../../src/domain/entities/user.entity";
import {
  BadRequestError,
  ForbiddenError,
  UnauthorizedError,
} from "../../../src/domain/errors";
import type { IRefreshTokenRepository } from "../../../src/domain/interfaces/refresh-token-repository.interface";
import type { IUserRepository } from "../../../src/domain/interfaces/user-repository.interface";

const createMocks = () => {
  const userRepository: IUserRepository = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    markEmailVerified: vi.fn(),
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

  const useCase = new LoginUserUseCase(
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

describe("LoginUserUseCase", () => {
  it("authenticates verified user with valid credentials and returns token pair", async () => {
    const {
      useCase,
      userRepository,
      refreshTokenRepository,
      passwordHasher,
      tokenService,
    } = createMocks();
    const now = new Date();
    const expiresAt = new Date("2026-01-08T00:00:00.000Z");
    const user = new User({
      id: "user-1",
      name: "Bob",
      email: "bob@example.com",
      password: "hashed-password",
      isVerified: true,
      createdAt: now,
      updatedAt: now,
    });

    vi.mocked(userRepository.findByEmail).mockResolvedValue(user);
    vi.mocked(passwordHasher.compare).mockResolvedValue(true);
    vi.mocked(tokenService.signAccessToken).mockReturnValue("access-jwt");
    vi.mocked(tokenService.signRefreshToken).mockReturnValue({
      token: "refresh-jwt",
      expiresAt,
    });
    vi.mocked(tokenService.hashToken).mockReturnValue("refresh-hash");

    const result = await useCase.execute({
      email: "  BOB@Example.com ",
      password: "Password123!",
    });

    expect(userRepository.findByEmail).toHaveBeenCalledWith("bob@example.com");
    expect(passwordHasher.compare).toHaveBeenCalledWith(
      "Password123!",
      "hashed-password",
    );
    expect(refreshTokenRepository.create).toHaveBeenCalledWith({
      userId: "user-1",
      tokenHash: "refresh-hash",
      expiresAt,
    });
    expect(result).toEqual({
      user: user.toJSON(),
      accessToken: "access-jwt",
      refreshToken: "refresh-jwt",
    });
    expect("password" in result.user).toBe(false);
  });

  it("throws BadRequestError for malformed email", async () => {
    const { useCase, userRepository } = createMocks();

    await expect(
      useCase.execute({
        email: "not-an-email",
        password: "Password123!",
      }),
    ).rejects.toThrow(BadRequestError);
    expect(userRepository.findByEmail).not.toHaveBeenCalled();
  });

  it("throws UnauthorizedError when user does not exist", async () => {
    const { useCase, userRepository, passwordHasher, tokenService } =
      createMocks();
    vi.mocked(userRepository.findByEmail).mockResolvedValue(null);

    await expect(
      useCase.execute({
        email: "missing@example.com",
        password: "Password123!",
      }),
    ).rejects.toThrow(UnauthorizedError);
    expect(passwordHasher.compare).not.toHaveBeenCalled();
    expect(tokenService.signAccessToken).not.toHaveBeenCalled();
  });

  it("throws UnauthorizedError when password does not match", async () => {
    const {
      useCase,
      userRepository,
      refreshTokenRepository,
      passwordHasher,
      tokenService,
    } = createMocks();
    const now = new Date();
    const user = new User({
      id: "user-1",
      name: "Bob",
      email: "bob@example.com",
      password: "hashed-password",
      isVerified: true,
      createdAt: now,
      updatedAt: now,
    });

    vi.mocked(userRepository.findByEmail).mockResolvedValue(user);
    vi.mocked(passwordHasher.compare).mockResolvedValue(false);

    await expect(
      useCase.execute({
        email: "bob@example.com",
        password: "WrongPassword",
      }),
    ).rejects.toThrow(UnauthorizedError);
    expect(refreshTokenRepository.create).not.toHaveBeenCalled();
    expect(tokenService.signAccessToken).not.toHaveBeenCalled();
  });

  it("throws ForbiddenError when user email is not verified", async () => {
    const {
      useCase,
      userRepository,
      refreshTokenRepository,
      passwordHasher,
      tokenService,
    } = createMocks();
    const now = new Date();
    const unverifiedUser = new User({
      id: "user-1",
      name: "Bob",
      email: "bob@example.com",
      password: "hashed-password",
      isVerified: false,
      createdAt: now,
      updatedAt: now,
    });

    vi.mocked(userRepository.findByEmail).mockResolvedValue(unverifiedUser);
    vi.mocked(passwordHasher.compare).mockResolvedValue(true);

    await expect(
      useCase.execute({
        email: "bob@example.com",
        password: "Password123!",
      }),
    ).rejects.toThrow(ForbiddenError);
    expect(refreshTokenRepository.create).not.toHaveBeenCalled();
    expect(tokenService.signAccessToken).not.toHaveBeenCalled();
  });
});
