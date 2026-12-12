import { createHash, randomUUID } from "node:crypto";
import jwt, { type JwtPayload, type SignOptions } from "jsonwebtoken";
import type {
  AuthTokenPayload,
  ITokenService,
  RefreshTokenPayload,
  SignedRefreshToken,
} from "../../application/interfaces/token-service.interface";
import { InternalServerError, UnauthorizedError } from "../../domain/errors";

/**
 * JWT implementation of ITokenService supporting access & refresh tokens.
 */
export class JwtTokenService implements ITokenService {
  private readonly refreshSecret: string;

  constructor(
    private readonly accessSecret: string,
    private readonly accessExpiresIn: SignOptions["expiresIn"] = "15m",
    refreshSecret?: string,
    private readonly refreshExpiresIn: SignOptions["expiresIn"] = "7d",
  ) {
    this.refreshSecret = refreshSecret ?? accessSecret;
  }

  signAccessToken(payload: AuthTokenPayload): string {
    this.ensureSecretConfigured(this.accessSecret, "JWT access secret");
    return jwt.sign({ ...payload, type: "access" }, this.accessSecret, {
      expiresIn: this.accessExpiresIn,
    });
  }

  verifyAccessToken(token: string): AuthTokenPayload {
    const decoded = this.verifyWithSecret(
      token,
      this.accessSecret,
      "JWT access secret",
    );

    if (
      decoded.type !== "access" ||
      typeof decoded.userId !== "string" ||
      typeof decoded.email !== "string"
    ) {
      throw new UnauthorizedError("Invalid authentication token");
    }

    return {
      userId: decoded.userId,
      email: decoded.email,
    };
  }

  signRefreshToken(payload: AuthTokenPayload): SignedRefreshToken {
    this.ensureSecretConfigured(this.refreshSecret, "JWT refresh secret");

    const jti = randomUUID();
    const token = jwt.sign(
      { ...payload, jti, type: "refresh" },
      this.refreshSecret,
      { expiresIn: this.refreshExpiresIn },
    );

    const decoded = jwt.decode(token) as JwtPayload | null;
    const expiresAt =
      decoded && typeof decoded.exp === "number"
        ? new Date(decoded.exp * 1000)
        : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    return { token, expiresAt };
  }

  verifyRefreshToken(token: string): RefreshTokenPayload {
    const decoded = this.verifyWithSecret(
      token,
      this.refreshSecret,
      "JWT refresh secret",
    );

    if (
      decoded.type !== "refresh" ||
      typeof decoded.userId !== "string" ||
      typeof decoded.email !== "string" ||
      typeof decoded.jti !== "string"
    ) {
      throw new UnauthorizedError("Invalid refresh token");
    }

    return {
      userId: decoded.userId,
      email: decoded.email,
      jti: decoded.jti,
    };
  }

  hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
  }

  private verifyWithSecret(
    token: string,
    secret: string,
    label: string,
  ): JwtPayload {
    this.ensureSecretConfigured(secret, label);

    try {
      const decoded = jwt.verify(token, secret);
      if (typeof decoded !== "object" || decoded === null) {
        throw new UnauthorizedError("Invalid authentication token");
      }
      return decoded;
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }
      throw new UnauthorizedError("Invalid or expired authentication token");
    }
  }

  private ensureSecretConfigured(secret: string, label: string): void {
    if (!secret) {
      throw new InternalServerError(`${label} is not configured`);
    }
  }
}
