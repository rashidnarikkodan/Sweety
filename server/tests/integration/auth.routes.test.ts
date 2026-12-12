import cookieParser from "cookie-parser";
import express, { Router } from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createAuthModule } from "../../src/container/auth.container";
import { BcryptPasswordHasher } from "../../src/infrastructure/services/bcrypt-password-hasher.service";
import { JwtTokenService } from "../../src/infrastructure/services/jwt-token.service";
import { errorHandler } from "../../src/presentation/middlewares/error-handler.middleware";
import { notFoundHandler } from "../../src/presentation/middlewares/not-found";
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from "../../src/shared/constants/auth.constants";
import { InMemoryRefreshTokenRepository } from "../helpers/in-memory-refresh-token.repository";
import { InMemoryUserRepository } from "../helpers/in-memory-user.repository";

const createTestApp = () => {
  const userRepository = new InMemoryUserRepository();
  const refreshTokenRepository = new InMemoryRefreshTokenRepository();
  const passwordHasher = new BcryptPasswordHasher(4);
  const tokenService = new JwtTokenService(
    "integration-access-secret",
    "15m",
    "integration-refresh-secret",
    "7d",
  );

  const authModule = createAuthModule({
    userRepository,
    refreshTokenRepository,
    passwordHasher,
    tokenService,
    isProduction: false,
    authRateLimiter: (_req, _res, next) => next(),
  });

  const apiRouter = Router();
  apiRouter.use("/auth", authModule.authRouter);

  const app = express();
  app.use(cookieParser());
  app.use(express.json());
  app.use("/api", apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, userRepository, refreshTokenRepository, tokenService };
};

const extractCookieValue = (
  setCookieHeader: string[] | string | undefined,
  cookieName: string,
): string | null => {
  const cookies = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];

  for (const cookie of cookies) {
    if (cookie.startsWith(`${cookieName}=`)) {
      return cookie.split(";")[0]?.slice(cookieName.length + 1) ?? null;
    }
  }
  return null;
};

describe("Auth API integration tests", () => {
  it("registers a user, sets access and refresh HTTP-only cookies, and hides password", async () => {
    const { app, userRepository } = createTestApp();

    const response = await request(app).post("/api/auth/register").send({
      name: "Alice",
      email: "Alice@Example.com",
      password: "Password123!",
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.user.email).toBe("alice@example.com");
    expect(response.body.data.user.password).toBeUndefined();

    const setCookie = response.headers["set-cookie"];
    const accessCookie = extractCookieValue(setCookie, ACCESS_COOKIE_NAME);
    const refreshCookie = extractCookieValue(setCookie, REFRESH_COOKIE_NAME);
    expect(accessCookie).toBeTruthy();
    expect(refreshCookie).toBeTruthy();
    expect(String(setCookie)).toContain("HttpOnly");

    const stored = await userRepository.findByEmail("alice@example.com");
    expect(stored?.password).not.toBe("Password123!");
  });

  it("rejects duplicate email registration with 409", async () => {
    const { app } = createTestApp();

    await request(app).post("/api/auth/register").send({
      name: "Alice",
      email: "alice@example.com",
      password: "Password123!",
    });

    const duplicate = await request(app).post("/api/auth/register").send({
      name: "Alice Again",
      email: "ALICE@example.com",
      password: "Password123!",
    });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.success).toBe(false);
  });

  it("validates registration payload and returns 400 on invalid fields", async () => {
    const { app } = createTestApp();

    const response = await request(app).post("/api/auth/register").send({
      name: "A",
      email: "invalid-email",
      password: "short",
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("logs in with valid credentials and rejects invalid credentials", async () => {
    const { app } = createTestApp();

    await request(app).post("/api/auth/register").send({
      name: "Bob",
      email: "bob@example.com",
      password: "Password123!",
    });

    const badLogin = await request(app).post("/api/auth/login").send({
      email: "bob@example.com",
      password: "WrongPassword",
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.success).toBe(false);

    const goodLogin = await request(app).post("/api/auth/login").send({
      email: "bob@example.com",
      password: "Password123!",
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.success).toBe(true);
    expect(goodLogin.body.data.user.email).toBe("bob@example.com");
    expect(goodLogin.body.data.user.password).toBeUndefined();
    expect(
      extractCookieValue(goodLogin.headers["set-cookie"], ACCESS_COOKIE_NAME),
    ).toBeTruthy();
    expect(
      extractCookieValue(goodLogin.headers["set-cookie"], REFRESH_COOKIE_NAME),
    ).toBeTruthy();
  });

  it("rotates refresh token on /api/auth/refresh and blocks token reuse", async () => {
    const { app } = createTestApp();

    const registerRes = await request(app).post("/api/auth/register").send({
      name: "Eve",
      email: "eve@example.com",
      password: "Password123!",
    });

    const initialRefresh = extractCookieValue(
      registerRes.headers["set-cookie"],
      REFRESH_COOKIE_NAME,
    );
    expect(initialRefresh).toBeTruthy();

    const refreshRes = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", [`${REFRESH_COOKIE_NAME}=${initialRefresh}`]);

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.success).toBe(true);

    const rotatedAccess = extractCookieValue(
      refreshRes.headers["set-cookie"],
      ACCESS_COOKIE_NAME,
    );
    const rotatedRefresh = extractCookieValue(
      refreshRes.headers["set-cookie"],
      REFRESH_COOKIE_NAME,
    );
    expect(rotatedAccess).toBeTruthy();
    expect(rotatedRefresh).toBeTruthy();
    expect(rotatedRefresh).not.toBe(initialRefresh);

    // Reusing the old refresh token must fail and revoke active tokens
    const replayRes = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", [`${REFRESH_COOKIE_NAME}=${initialRefresh}`]);
    expect(replayRes.status).toBe(401);

    const revokedFollowUp = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", [`${REFRESH_COOKIE_NAME}=${rotatedRefresh}`]);
    expect(revokedFollowUp.status).toBe(401);
  });

  it("rejects missing refresh token and prevents using access token as refresh token", async () => {
    const { app } = createTestApp();

    const missingRes = await request(app).post("/api/auth/refresh");
    expect(missingRes.status).toBe(401);

    const registerRes = await request(app).post("/api/auth/register").send({
      name: "Frank",
      email: "frank@example.com",
      password: "Password123!",
    });

    const accessToken = extractCookieValue(
      registerRes.headers["set-cookie"],
      ACCESS_COOKIE_NAME,
    );

    const misuseRes = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", [`${REFRESH_COOKIE_NAME}=${accessToken}`]);
    expect(misuseRes.status).toBe(401);
  });

  it("protects /api/auth/me and authenticates via cookie or Bearer token", async () => {
    const { app } = createTestApp();

    const unauthenticated = await request(app).get("/api/auth/me");
    expect(unauthenticated.status).toBe(401);

    const invalidToken = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid-token");
    expect(invalidToken.status).toBe(401);

    const registerRes = await request(app).post("/api/auth/register").send({
      name: "Carol",
      email: "carol@example.com",
      password: "Password123!",
    });

    const token = extractCookieValue(
      registerRes.headers["set-cookie"],
      ACCESS_COOKIE_NAME,
    );

    const meViaCookie = await request(app)
      .get("/api/auth/me")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${token}`]);
    expect(meViaCookie.status).toBe(200);
    expect(meViaCookie.body.data.user.email).toBe("carol@example.com");
    expect(meViaCookie.body.data.user.password).toBeUndefined();

    const meViaBearer = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(meViaBearer.status).toBe(200);
    expect(meViaBearer.body.data.user.email).toBe("carol@example.com");
  });

  it("logs out, revokes refresh token, and clears both auth cookies", async () => {
    const { app } = createTestApp();

    const registerRes = await request(app).post("/api/auth/register").send({
      name: "Dave",
      email: "dave@example.com",
      password: "Password123!",
    });

    const accessToken = extractCookieValue(
      registerRes.headers["set-cookie"],
      ACCESS_COOKIE_NAME,
    );
    const refreshToken = extractCookieValue(
      registerRes.headers["set-cookie"],
      REFRESH_COOKIE_NAME,
    );

    const logoutRes = await request(app)
      .post("/api/auth/logout")
      .set("Cookie", [
        `${ACCESS_COOKIE_NAME}=${accessToken}`,
        `${REFRESH_COOKIE_NAME}=${refreshToken}`,
      ]);

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.success).toBe(true);
    expect(
      extractCookieValue(logoutRes.headers["set-cookie"], ACCESS_COOKIE_NAME),
    ).toBe("");
    expect(
      extractCookieValue(logoutRes.headers["set-cookie"], REFRESH_COOKIE_NAME),
    ).toBe("");

    // Refresh token must no longer work after logout
    const refreshAfterLogout = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", [`${REFRESH_COOKIE_NAME}=${refreshToken}`]);
    expect(refreshAfterLogout.status).toBe(401);
  });
});
