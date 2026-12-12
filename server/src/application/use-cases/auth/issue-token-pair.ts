import type { IRefreshTokenRepository } from "../../../domain/interfaces/refresh-token-repository.interface";
import type { TokenPairDTO } from "../../dtos/auth.dto";
import type {
  AuthTokenPayload,
  ITokenService,
} from "../../interfaces/token-service.interface";

/**
 * Issues an access/refresh token pair and persists the hashed refresh token.
 */
export async function issueTokenPair(
  payload: AuthTokenPayload,
  tokenService: ITokenService,
  refreshTokenRepository: IRefreshTokenRepository,
): Promise<TokenPairDTO> {
  const accessToken = tokenService.signAccessToken(payload);
  const { token: refreshToken, expiresAt } =
    tokenService.signRefreshToken(payload);

  await refreshTokenRepository.create({
    userId: payload.userId,
    tokenHash: tokenService.hashToken(refreshToken),
    expiresAt,
  });

  return { accessToken, refreshToken };
}
