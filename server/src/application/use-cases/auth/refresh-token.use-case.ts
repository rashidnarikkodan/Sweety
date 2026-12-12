import { UnauthorizedError } from "../../../domain/errors";
import type { IRefreshTokenRepository } from "../../../domain/interfaces/refresh-token-repository.interface";
import type { IUserRepository } from "../../../domain/interfaces/user-repository.interface";
import type { TokenPairDTO } from "../../dtos/auth.dto";
import type { IRefreshTokenUseCase } from "../../interfaces/auth-use-cases.interface";
import type { ITokenService } from "../../interfaces/token-service.interface";
import { issueTokenPair } from "./issue-token-pair";

/**
 * Rotates a valid refresh token and issues a new access/refresh token pair.
 */
export class RefreshTokenUseCase implements IRefreshTokenUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(refreshToken: string): Promise<TokenPairDTO> {
    if (!refreshToken.trim()) {
      throw new UnauthorizedError("Refresh token is required");
    }

    const payload = this.tokenService.verifyRefreshToken(refreshToken);
    const tokenHash = this.tokenService.hashToken(refreshToken);
    const storedToken =
      await this.refreshTokenRepository.findByTokenHash(tokenHash);

    if (!storedToken) {
      throw new UnauthorizedError("Invalid refresh token");
    }

    if (storedToken.isRevoked()) {
      // Revoke all active sessions if a previously rotated token is replayed.
      await this.refreshTokenRepository.revokeAllForUser(storedToken.userId);
      throw new UnauthorizedError("Refresh token has been revoked");
    }

    if (storedToken.isExpired()) {
      throw new UnauthorizedError("Refresh token has expired");
    }

    const user = await this.userRepository.findById(payload.userId);
    if (!user) {
      throw new UnauthorizedError("User not found");
    }

    await this.refreshTokenRepository.revokeByTokenHash(tokenHash);

    return issueTokenPair(
      { userId: user.id, email: user.email },
      this.tokenService,
      this.refreshTokenRepository,
    );
  }
}
