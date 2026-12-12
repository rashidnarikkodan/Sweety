export interface AuthTokenPayload {
  userId: string;
  email: string;
}

export interface RefreshTokenPayload extends AuthTokenPayload {
  jti: string;
}

export interface SignedRefreshToken {
  token: string;
  expiresAt: Date;
}

/**
 * Port for issuing, verifying, and hashing authentication tokens.
 */
export interface ITokenService {
  signAccessToken(payload: AuthTokenPayload): string;
  verifyAccessToken(token: string): AuthTokenPayload;
  signRefreshToken(payload: AuthTokenPayload): SignedRefreshToken;
  verifyRefreshToken(token: string): RefreshTokenPayload;
  hashToken(token: string): string;
}
