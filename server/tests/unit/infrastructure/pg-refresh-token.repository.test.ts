import type { Pool } from "pg";
import { describe, expect, it, vi } from "vitest";
import { RefreshToken } from "../../../src/domain/entities/refresh-token.entity";
import { PgRefreshTokenRepository } from "../../../src/infrastructure/repositories/pg-refresh-token.repository";

const createMockPool = () => {
  const query = vi.fn();
  const pool = { query } as unknown as Pool;
  return { pool, query };
};

describe("PgRefreshTokenRepository", () => {
  const sampleRow = {
    id: "rt-1",
    user_id: "user-1",
    token_hash: "hash-abc",
    expires_at: new Date("2026-01-08T00:00:00.000Z"),
    revoked_at: null,
    created_at: new Date("2026-01-01T00:00:00.000Z"),
  };

  it("create inserts a refresh token and maps it to RefreshToken entity", async () => {
    const { pool, query } = createMockPool();
    const repo = new PgRefreshTokenRepository(pool);
    const expiresAt = new Date("2026-01-08T00:00:00.000Z");

    query.mockResolvedValueOnce({ rows: [sampleRow] });
    const created = await repo.create({
      userId: "user-1",
      tokenHash: "hash-abc",
      expiresAt,
    });

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO refresh_tokens"),
      ["user-1", "hash-abc", expiresAt],
    );
    expect(created).toBeInstanceOf(RefreshToken);
    expect(created.userId).toBe("user-1");
    expect(created.tokenHash).toBe("hash-abc");
    expect(created.revokedAt).toBeNull();
  });

  it("findByTokenHash returns mapped RefreshToken or null", async () => {
    const { pool, query } = createMockPool();
    const repo = new PgRefreshTokenRepository(pool);

    query.mockResolvedValueOnce({ rows: [sampleRow] });
    const found = await repo.findByTokenHash("hash-abc");
    expect(found?.id).toBe("rt-1");

    query.mockResolvedValueOnce({ rows: [] });
    await expect(repo.findByTokenHash("missing")).resolves.toBeNull();
  });

  it("revokeByTokenHash and revokeAllForUser execute update queries", async () => {
    const { pool, query } = createMockPool();
    const repo = new PgRefreshTokenRepository(pool);

    query.mockResolvedValue({ rows: [] });

    await repo.revokeByTokenHash("hash-abc");
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("WHERE token_hash = $1"),
      ["hash-abc"],
    );

    await repo.revokeAllForUser("user-1");
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("WHERE user_id = $1 AND revoked_at IS NULL"),
      ["user-1"],
    );
  });
});
