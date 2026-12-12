import { describe, expect, it, vi } from "vitest";
import type { ITokenService } from "../../../src/application/interfaces/token-service.interface";
import { LogoutUserUseCase } from "../../../src/application/use-cases/auth/logout-user.use-case";
import type { IRefreshTokenRepository } from "../../../src/domain/interfaces/refresh-token-repository.interface";

const createMocks = () => {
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

  const useCase = new LogoutUserUseCase(refreshTokenRepository, tokenService);
  return { useCase, refreshTokenRepository, tokenService };
};

describe("LogoutUserUseCase", () => {
  it("revokes the hashed refresh token when provided", async () => {
    const { useCase, refreshTokenRepository, tokenService } = createMocks();
    vi.mocked(tokenService.hashToken).mockReturnValue("hashed-refresh");

    await useCase.execute("  raw-refresh-token  ");

    expect(tokenService.hashToken).toHaveBeenCalledWith("raw-refresh-token");
    expect(refreshTokenRepository.revokeByTokenHash).toHaveBeenCalledWith(
      "hashed-refresh",
    );
  });

  it("does nothing when refresh token is missing or blank", async () => {
    const { useCase, refreshTokenRepository, tokenService } = createMocks();

    await useCase.execute(undefined);
    await useCase.execute("   ");

    expect(tokenService.hashToken).not.toHaveBeenCalled();
    expect(refreshTokenRepository.revokeByTokenHash).not.toHaveBeenCalled();
  });
});
