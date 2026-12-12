import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";
import {
  InternalServerError,
  UnauthorizedError,
} from "../../../src/domain/errors";
import { JwtTokenService } from "../../../src/infrastructure/services/jwt-token.service";

const ACCESS_SECRET = "test-access-secret";
const REFRESH_SECRET = "test-refresh-secret";

describe("JwtTokenService", () => {
  it("signs and verifies access and refresh tokens with distinct types", () => {
    const service = new JwtTokenService(
      ACCESS_SECRET,
      "15m",
      REFRESH_SECRET,
      "7d",
    );

    const accessToken = service.signAccessToken({
      userId: "user-123",
      email: "alice@example.com",
    });
    const refresh = service.signRefreshToken({
      userId: "user-123",
      email: "alice@example.com",
    });

    expect(service.verifyAccessToken(accessToken)).toEqual({
      userId: "user-123",
      email: "alice@example.com",
    });

    const verifiedRefresh = service.verifyRefreshToken(refresh.token);
    expect(verifiedRefresh.userId).toBe("user-123");
    expect(verifiedRefresh.email).toBe("alice@example.com");
    expect(verifiedRefresh.jti).toBeTruthy();
    expect(refresh.expiresAt.getTime()).toBeGreaterThan(Date.now());
  });

  it("prevents token-type confusion even when sharing a secret", () => {
    const service = new JwtTokenService(
      ACCESS_SECRET,
      "15m",
      ACCESS_SECRET,
      "7d",
    );

    const accessToken = service.signAccessToken({
      userId: "user-1",
      email: "alice@example.com",
    });
    const { token: refreshToken } = service.signRefreshToken({
      userId: "user-1",
      email: "alice@example.com",
    });

    expect(() => service.verifyAccessToken(refreshToken)).toThrow(
      UnauthorizedError,
    );
    expect(() => service.verifyRefreshToken(accessToken)).toThrow(
      UnauthorizedError,
    );
  });

  it("throws InternalServerError when secret is empty", () => {
    const service = new JwtTokenService("");

    expect(() =>
      service.signAccessToken({ userId: "user-1", email: "a@b.com" }),
    ).toThrow(InternalServerError);
    expect(() =>
      service.signRefreshToken({ userId: "user-1", email: "a@b.com" }),
    ).toThrow(InternalServerError);
    expect(() => service.verifyAccessToken("some-token")).toThrow(
      InternalServerError,
    );
  });

  it("throws UnauthorizedError for malformed, foreign, or expired tokens", () => {
    const service = new JwtTokenService(
      ACCESS_SECRET,
      "15m",
      REFRESH_SECRET,
      "7d",
    );
    const foreignToken = jwt.sign(
      { userId: "user-1", email: "alice@example.com", type: "access" },
      "other-secret",
    );
    const expiredToken = jwt.sign(
      { userId: "user-1", email: "alice@example.com", type: "access" },
      ACCESS_SECRET,
      { expiresIn: -10 },
    );

    expect(() => service.verifyAccessToken("not.a.jwt")).toThrow(
      UnauthorizedError,
    );
    expect(() => service.verifyAccessToken(foreignToken)).toThrow(
      UnauthorizedError,
    );
    expect(() => service.verifyAccessToken(expiredToken)).toThrow(
      UnauthorizedError,
    );
  });

  it("hashes tokens deterministically with SHA-256", () => {
    const service = new JwtTokenService(ACCESS_SECRET);
    const hash1 = service.hashToken("token-abc");
    const hash2 = service.hashToken("token-abc");
    const hash3 = service.hashToken("token-xyz");

    expect(hash1).toHaveLength(64);
    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(hash3);
  });
});
