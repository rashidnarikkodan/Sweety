import { describe, expect, it } from "vitest";
import { RefreshToken } from "../../../src/domain/entities/refresh-token.entity";

describe("RefreshToken entity", () => {
  it("tracks active, revoked, and expired states", () => {
    const now = new Date("2026-01-01T12:00:00.000Z");
    const token = new RefreshToken({
      id: "rt-1",
      userId: "user-1",
      tokenHash: "hash-1",
      expiresAt: new Date("2026-01-08T12:00:00.000Z"),
      revokedAt: null,
      createdAt: now,
    });

    expect(token.isRevoked()).toBe(false);
    expect(token.isExpired(now)).toBe(false);
    expect(token.isActive(now)).toBe(true);

    expect(token.isExpired(new Date("2026-01-08T12:00:00.000Z"))).toBe(true);
    expect(token.isActive(new Date("2026-01-09T00:00:00.000Z"))).toBe(false);

    token.revoke(new Date("2026-01-02T00:00:00.000Z"));
    expect(token.isRevoked()).toBe(true);
    expect(token.isActive(now)).toBe(false);
  });
});
