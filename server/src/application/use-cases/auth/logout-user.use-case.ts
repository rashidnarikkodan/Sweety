import type { IRefreshTokenRepository } from "../../../domain/interfaces/refresh-token-repository.interface";
import type { ILogoutUserUseCase } from "../../interfaces/auth-use-cases.interface";
import type { ITokenService } from "../../interfaces/token-service.interface";

/**
 * Revokes the caller's refresh token on logout when present.
 */
export class LogoutUserUseCase implements ILogoutUserUseCase {
  constructor(
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(refreshToken?: string): Promise<void> {
    if (!refreshToken || !refreshToken.trim()) {
      return;
    }

    const tokenHash = this.tokenService.hashToken(refreshToken.trim());
    await this.refreshTokenRepository.revokeByTokenHash(tokenHash);
  }
}
