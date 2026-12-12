import { randomUUID } from "node:crypto";
import { RefreshToken } from "../../src/domain/entities/refresh-token.entity";
import type {
  CreateRefreshTokenInput,
  IRefreshTokenRepository,
} from "../../src/domain/interfaces/refresh-token-repository.interface";

/**
 * In-memory implementation of IRefreshTokenRepository for isolated tests.
 */
export class InMemoryRefreshTokenRepository implements IRefreshTokenRepository {
  private readonly tokens = new Map<string, RefreshToken>();

  async create(data: CreateRefreshTokenInput): Promise<RefreshToken> {
    const token = new RefreshToken({
      id: randomUUID(),
      userId: data.userId,
      tokenHash: data.tokenHash,
      expiresAt: data.expiresAt,
      revokedAt: null,
      createdAt: new Date(),
    });

    this.tokens.set(data.tokenHash, token);
    return token;
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    return this.tokens.get(tokenHash) ?? null;
  }

  async revokeByTokenHash(tokenHash: string): Promise<void> {
    const token = this.tokens.get(tokenHash);
    if (token && !token.isRevoked()) {
      token.revoke();
    }
  }

  async revokeAllForUser(userId: string): Promise<void> {
    for (const token of this.tokens.values()) {
      if (token.userId === userId && !token.isRevoked()) {
        token.revoke();
      }
    }
  }
}
