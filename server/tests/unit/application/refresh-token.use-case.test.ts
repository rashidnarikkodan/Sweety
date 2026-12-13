import { describe, expect, it, vi } from "vitest";
import type { ITokenService } from "../../../src/application/interfaces/token-service.interface";
import { RefreshTokenUseCase } from "../../../src/application/use-cases/auth/refresh-token.use-case";
import { RefreshToken } from "../../../src/domain/entities/refresh-token.entity";
import { User } from "../../../src/domain/entities/user.entity";
import { UnauthorizedError } from "../../../src/domain/errors";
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

  const tokenService: ITokenService = {
    signAccessToken: vi.fn(),
    verifyAccessToken: vi.fn(),
    signRefreshToken: vi.fn(),
    verifyRefreshToken: vi.fn(),
    hashToken: vi.fn(),
  };

  const useCase = new RefreshTokenUseCase(
    userRepository,
    refreshTokenRepository,
    tokenService,
  );

  return { useCase, userRepository, refreshTokenRepository, tokenService };
};

describe("RefreshTokenUseCase", () => {
  const sampleUser = new User({
    id: "user-1",
    name: "Alice",
    email: "alice@example.com",
    password: "hashed-password",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-01T00:00:00.000Z"),
  });

  it("rotates active refresh token and returns a new token pair", async () => {
    const { useCase, userRepository, refreshTokenRepository, tokenService } =
      createMocks();
    const futureDate = new Date(Date.now() + 60 * 60 * 1000);
    const storedToken = new RefreshToken({
      id: "rt-1",
      userId: "user-1",
      tokenHash: "old-hash",
      expiresAt: futureDate,
      revokedAt: null,
      createdAt: new Date(),
    });

    vi.mocked(tokenService.verifyRefreshToken).mockReturnValue({
      userId: "user-1",
      email: "alice@example.com",
      jti: "jti-1",
    });
    vi.mocked(tokenService.hashToken)
      .mockReturnValueOnce("old-hash")
      .mockReturnValueOnce("new-hash");
    vi.mocked(refreshTokenRepository.findByTokenHash).mockResolvedValue(
      storedToken,
    );
    vi.mocked(userRepository.findById).mockResolvedValue(sampleUser);
    vi.mocked(tokenService.signAccessToken).mockReturnValue("new-access-jwt");
    vi.mocked(tokenService.signRefreshToken).mockReturnValue({
      token: "new-refresh-jwt",
      expiresAt: futureDate,
    });

    const result = await useCase.execute("old-refresh-jwt");

    expect(refreshTokenRepository.revokeByTokenHash).toHaveBeenCalledWith(
      "old-hash",
    );
    expect(refreshTokenRepository.create).toHaveBeenCalledWith({
      userId: "user-1",
      tokenHash: "new-hash",
      expiresAt: futureDate,
    });
    expect(result).toEqual({
      accessToken: "new-access-jwt",
      refreshToken: "new-refresh-jwt",
    });
  });

  it("rejects empty or unknown refresh tokens", async () => {
    const { useCase, refreshTokenRepository, tokenService } = createMocks();

    await expect(useCase.execute("   ")).rejects.toThrow(UnauthorizedError);

    vi.mocked(tokenService.verifyRefreshToken).mockReturnValue({
      userId: "user-1",
      email: "alice@example.com",
      jti: "jti-1",
    });
    vi.mocked(tokenService.hashToken).mockReturnValue("missing-hash");
    vi.mocked(refreshTokenRepository.findByTokenHash).mockResolvedValue(null);

    await expect(useCase.execute("unknown-token")).rejects.toThrow(
      UnauthorizedError,
    );
  });

  it("revokes all user tokens when a revoked refresh token is reused", async () => {
    const { useCase, refreshTokenRepository, tokenService } = createMocks();
    const revokedToken = new RefreshToken({
      id: "rt-1",
      userId: "user-1",
      tokenHash: "revoked-hash",
      expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      revokedAt: new Date(),
      createdAt: new Date(),
    });

    vi.mocked(tokenService.verifyRefreshToken).mockReturnValue({
      userId: "user-1",
      email: "alice@example.com",
      jti: "jti-1",
    });
    vi.mocked(tokenService.hashToken).mockReturnValue("revoked-hash");
    vi.mocked(refreshTokenRepository.findByTokenHash).mockResolvedValue(
      revokedToken,
    );

    await expect(useCase.execute("reused-token")).rejects.toThrow(
      UnauthorizedError,
    );
    expect(refreshTokenRepository.revokeAllForUser).toHaveBeenCalledWith(
      "user-1",
    );
    expect(refreshTokenRepository.create).not.toHaveBeenCalled();
  });

  it("rejects expired stored refresh tokens", async () => {
    const { useCase, refreshTokenRepository, tokenService } = createMocks();
    const expiredToken = new RefreshToken({
      id: "rt-1",
      userId: "user-1",
      tokenHash: "expired-hash",
      expiresAt: new Date(Date.now() - 1000),
      revokedAt: null,
      createdAt: new Date(),
    });

    vi.mocked(tokenService.verifyRefreshToken).mockReturnValue({
      userId: "user-1",
      email: "alice@example.com",
      jti: "jti-1",
    });
    vi.mocked(tokenService.hashToken).mockReturnValue("expired-hash");
    vi.mocked(refreshTokenRepository.findByTokenHash).mockResolvedValue(
      expiredToken,
    );

    await expect(useCase.execute("expired-token")).rejects.toThrow(
      UnauthorizedError,
    );
    expect(refreshTokenRepository.create).not.toHaveBeenCalled();
  });
});
