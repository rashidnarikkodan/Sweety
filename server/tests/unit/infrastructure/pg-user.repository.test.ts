import type { Pool } from "pg";
import { describe, expect, it, vi } from "vitest";
import { User } from "../../../src/domain/entities/user.entity";
import { ConflictError } from "../../../src/domain/errors";
import { PgUserRepository } from "../../../src/infrastructure/repositories/pg-user.repository";

const createMockPool = () => {
  const query = vi.fn();
  const pool = { query } as unknown as Pool;
  return { pool, query };
};

describe("PgUserRepository", () => {
  const sampleRow = {
    id: "uuid-1",
    name: "Alice",
    email: "alice@example.com",
    password_hash: "hashed-pw",
    is_verified: false,
    created_at: new Date("2026-01-01T00:00:00.000Z"),
    updated_at: new Date("2026-01-02T00:00:00.000Z"),
  };

  it("findByEmail returns a mapped User entity when found and null when absent", async () => {
    const { pool, query } = createMockPool();
    const repo = new PgUserRepository(pool);

    query.mockResolvedValueOnce({ rows: [sampleRow] });
    const found = await repo.findByEmail("alice@example.com");

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("WHERE LOWER(email) = LOWER($1)"),
      ["alice@example.com"],
    );
    expect(found).toBeInstanceOf(User);
    expect(found?.id).toBe("uuid-1");
    expect(found?.isVerified).toBe(false);

    query.mockResolvedValueOnce({ rows: [] });
    const missing = await repo.findByEmail("missing@example.com");
    expect(missing).toBeNull();
  });

  it("findById returns a mapped User entity when found and null when absent", async () => {
    const { pool, query } = createMockPool();
    const repo = new PgUserRepository(pool);

    query.mockResolvedValueOnce({ rows: [sampleRow] });
    const found = await repo.findById("uuid-1");

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("WHERE id = $1"),
      ["uuid-1"],
    );
    expect(found?.email).toBe("alice@example.com");

    query.mockResolvedValueOnce({ rows: [] });
    await expect(repo.findById("missing-id")).resolves.toBeNull();
  });

  it("create inserts a user and returns the mapped User entity", async () => {
    const { pool, query } = createMockPool();
    const repo = new PgUserRepository(pool);

    query.mockResolvedValueOnce({ rows: [sampleRow] });
    const created = await repo.create({
      name: "Alice",
      email: "alice@example.com",
      password: "hashed-pw",
    });

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO users"),
      ["Alice", "alice@example.com", "hashed-pw", false],
    );
    expect(created).toBeInstanceOf(User);
    expect(created.toJSON()).toEqual({
      id: "uuid-1",
      name: "Alice",
      email: "alice@example.com",
      isVerified: false,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    });
  });

  it("markEmailVerified updates is_verified to true", async () => {
    const { pool, query } = createMockPool();
    const repo = new PgUserRepository(pool);

    query.mockResolvedValueOnce({
      rows: [{ ...sampleRow, is_verified: true }],
    });
    const verified = await repo.markEmailVerified("uuid-1");

    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("SET is_verified = TRUE"),
      ["uuid-1"],
    );
    expect(verified?.isVerified).toBe(true);
  });

  it("maps PostgreSQL unique constraint violation (23505) to ConflictError", async () => {
    const { pool, query } = createMockPool();
    const repo = new PgUserRepository(pool);

    query.mockRejectedValueOnce({ code: "23505" });

    await expect(
      repo.create({
        name: "Alice",
        email: "alice@example.com",
        password: "hashed-pw",
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("rethrows unexpected database errors", async () => {
    const { pool, query } = createMockPool();
    const repo = new PgUserRepository(pool);
    const dbError = new Error("connection lost");

    query.mockRejectedValueOnce(dbError);

    await expect(
      repo.create({
        name: "Alice",
        email: "alice@example.com",
        password: "hashed-pw",
      }),
    ).rejects.toThrow("connection lost");
  });
});
