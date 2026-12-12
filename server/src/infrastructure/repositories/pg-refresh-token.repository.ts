import type { Pool } from "pg";
import { RefreshToken } from "../../domain/entities/refresh-token.entity";
import type {
  CreateRefreshTokenInput,
  IRefreshTokenRepository,
} from "../../domain/interfaces/refresh-token-repository.interface";

interface RefreshTokenRow {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: Date;
  revoked_at: Date | null;
  created_at: Date;
}

/**
 * PostgreSQL implementation of IRefreshTokenRepository.
 */
export class PgRefreshTokenRepository implements IRefreshTokenRepository {
  constructor(private readonly db: Pool) {}

  async create(data: CreateRefreshTokenInput): Promise<RefreshToken> {
    const query = `
      INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
      VALUES ($1, $2, $3)
      RETURNING id, user_id, token_hash, expires_at, revoked_at, created_at
    `;
    const result = await this.db.query<RefreshTokenRow>(query, [
      data.userId,
      data.tokenHash,
      data.expiresAt,
    ]);
    return this.toEntity(result.rows[0]);
  }

  async findByTokenHash(tokenHash: string): Promise<RefreshToken | null> {
    const query = `
      SELECT id, user_id, token_hash, expires_at, revoked_at, created_at
      FROM refresh_tokens
      WHERE token_hash = $1
      LIMIT 1
    `;
    const result = await this.db.query<RefreshTokenRow>(query, [tokenHash]);
    const row = result.rows[0];
    return row ? this.toEntity(row) : null;
  }

  async revokeByTokenHash(tokenHash: string): Promise<void> {
    const query = `
      UPDATE refresh_tokens
      SET revoked_at = COALESCE(revoked_at, NOW())
      WHERE token_hash = $1
    `;
    await this.db.query(query, [tokenHash]);
  }

  async revokeAllForUser(userId: string): Promise<void> {
    const query = `
      UPDATE refresh_tokens
      SET revoked_at = COALESCE(revoked_at, NOW())
      WHERE user_id = $1 AND revoked_at IS NULL
    `;
    await this.db.query(query, [userId]);
  }

  private toEntity(row: RefreshTokenRow): RefreshToken {
    return new RefreshToken({
      id: row.id,
      userId: row.user_id,
      tokenHash: row.token_hash,
      expiresAt: new Date(row.expires_at),
      revokedAt: row.revoked_at ? new Date(row.revoked_at) : null,
      createdAt: new Date(row.created_at),
    });
  }
}
