import cookieParser from "cookie-parser";
import express, { Router } from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import type { IEmailService } from "../../src/application/interfaces/email-service.interface";
import { createAuthModule } from "../../src/container/auth.container";
import { BcryptPasswordHasher } from "../../src/infrastructure/services/bcrypt-password-hasher.service";
import { CryptoOtpService } from "../../src/infrastructure/services/crypto-otp.service";
import { JwtTokenService } from "../../src/infrastructure/services/jwt-token.service";
import { errorHandler } from "../../src/presentation/middlewares/error-handler.middleware";
import { notFoundHandler } from "../../src/presentation/middlewares/not-found";
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
} from "../../src/shared/constants/auth.constants";
import { InMemoryOtpRepository } from "../helpers/in-memory-otp.repository";
import { InMemoryRefreshTokenRepository } from "../helpers/in-memory-refresh-token.repository";
import { InMemoryUserRepository } from "../helpers/in-memory-user.repository";

const createTestApp = (otpCooldownMs = 0) => {
  const userRepository = new InMemoryUserRepository();
  const otpRepository = new InMemoryOtpRepository();
  const refreshTokenRepository = new InMemoryRefreshTokenRepository();
  const passwordHasher = new BcryptPasswordHasher(4);
  const otpService = new CryptoOtpService();
  const sentOtps = new Map<string, string>();
  const emailService: IEmailService = {
    async sendOtpEmail({ to, otp }) {
      sentOtps.set(to, otp);
    },
  };
  const tokenService = new JwtTokenService(
    "integration-access-secret",
    "15m",
    "integration-refresh-secret",
    "7d",
  );

  const authModule = createAuthModule({
    userRepository,
    otpRepository,
    refreshTokenRepository,
    passwordHasher,
    otpService,
    emailService,
    tokenService,
    isProduction: false,
    otpCooldownMs,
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

  return {
    app,
    userRepository,
    otpRepository,
    refreshTokenRepository,
    tokenService,
    sentOtps,
  };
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

const registerAndVerifyUser = async (
  app: ReturnType<typeof createTestApp>["app"],
  sentOtps: Map<string, string>,
  user: { name: string; email: string; password: string },
) => {
  const registerRes = await request(app).post("/api/auth/register").send(user);
  expect(registerRes.status).toBe(201);

  const normalizedEmail = user.email.trim().toLowerCase();
  const otp = sentOtps.get(normalizedEmail);
  expect(otp).toMatch(/^\d{6}$/);

  const verifyRes = await request(app).post("/api/auth/verify-otp").send({
    email: normalizedEmail,
    otp,
  });
  expect(verifyRes.status).toBe(200);
  return verifyRes;
};

describe("Auth API integration tests", () => {
  it("registers an unverified user, sends OTP, and verifies email to issue cookies", async () => {
    const { app, userRepository, sentOtps } = createTestApp();

    const registerRes = await request(app).post("/api/auth/register").send({
      name: "Alice",
      email: "Alice@Example.com",
      password: "Password123!",
    });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.success).toBe(true);
    expect(registerRes.body.data.requiresVerification).toBe(true);
    expect(registerRes.body.data.user.email).toBe("alice@example.com");
    expect(registerRes.body.data.user.isVerified).toBe(false);
    expect(registerRes.body.data.user.password).toBeUndefined();
    expect(registerRes.headers["set-cookie"]).toBeUndefined();

    const stored = await userRepository.findByEmail("alice@example.com");
    expect(stored?.password).not.toBe("Password123!");

    const otp = sentOtps.get("alice@example.com");
    expect(otp).toMatch(/^\d{6}$/);

    const badOtpRes = await request(app).post("/api/auth/verify-otp").send({
      email: "alice@example.com",
      otp: "000000",
    });
    expect(badOtpRes.status).toBe(400);

    const verifyRes = await request(app).post("/api/auth/verify-otp").send({
      email: "alice@example.com",
      otp,
    });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.user.isVerified).toBe(true);
    expect(
      extractCookieValue(verifyRes.headers["set-cookie"], ACCESS_COOKIE_NAME),
    ).toBeTruthy();
    expect(
      extractCookieValue(verifyRes.headers["set-cookie"], REFRESH_COOKIE_NAME),
    ).toBeTruthy();
    expect(String(verifyRes.headers["set-cookie"])).toContain("HttpOnly");
  });

  it("resends OTP, invalidates the old code, and enforces cooldown", async () => {
    const { app, sentOtps } = createTestApp(60_000);

    await request(app).post("/api/auth/register").send({
      name: "Grace",
      email: "grace@example.com",
      password: "Password123!",
    });

    const cooldownRes = await request(app).post("/api/auth/resend-otp").send({
      email: "grace@example.com",
    });
    expect(cooldownRes.status).toBe(429);

    const noCooldown = createTestApp(0);
    await request(noCooldown.app).post("/api/auth/register").send({
      name: "Grace",
      email: "grace@example.com",
      password: "Password123!",
    });
    const firstOtp = noCooldown.sentOtps.get("grace@example.com");

    const resendRes = await request(noCooldown.app)
      .post("/api/auth/resend-otp")
      .send({ email: "grace@example.com" });
    expect(resendRes.status).toBe(200);

    const secondOtp = noCooldown.sentOtps.get("grace@example.com");
    expect(secondOtp).toMatch(/^\d{6}$/);

    if (firstOtp !== secondOtp) {
      const oldAttempt = await request(noCooldown.app)
        .post("/api/auth/verify-otp")
        .send({ email: "grace@example.com", otp: firstOtp });
      expect(oldAttempt.status).toBe(400);
    }

    const validAttempt = await request(noCooldown.app)
      .post("/api/auth/verify-otp")
      .send({ email: "grace@example.com", otp: secondOtp });
    expect(validAttempt.status).toBe(200);
    expect(sentOtps.get("grace@example.com")).toBeTruthy();
  });

  it("blocks login for unverified users with 403, sends fresh OTP, and allows verification", async () => {
    const { app, userRepository, otpRepository, sentOtps } = createTestApp();

    await request(app).post("/api/auth/register").send({
      name: "Henry",
      email: "henry@example.com",
      password: "Password123!",
    });

    const user = await userRepository.findByEmail("henry@example.com");
    await otpRepository.invalidateAllForUser(user!.id);
    sentOtps.delete("henry@example.com");

    const unverifiedLogin = await request(app).post("/api/auth/login").send({
      email: "henry@example.com",
      password: "Password123!",
    });
    expect(unverifiedLogin.status).toBe(403);
    expect(unverifiedLogin.body.success).toBe(false);

    const freshOtp = sentOtps.get("henry@example.com");
    expect(freshOtp).toMatch(/^\d{6}$/);

    const verifyRes = await request(app).post("/api/auth/verify-otp").send({
      email: "henry@example.com",
      otp: freshOtp,
    });
    expect(verifyRes.status).toBe(200);

    const verifiedLogin = await request(app).post("/api/auth/login").send({
      email: "henry@example.com",
      password: "Password123!",
    });
    expect(verifiedLogin.status).toBe(200);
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

  it("validates registration and OTP payloads with 400 on invalid fields", async () => {
    const { app } = createTestApp();

    const response = await request(app).post("/api/auth/register").send({
      name: "A",
      email: "invalid-email",
      password: "short",
    });
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);

    const invalidOtp = await request(app).post("/api/auth/verify-otp").send({
      email: "alice@example.com",
      otp: "123",
    });
    expect(invalidOtp.status).toBe(400);
  });

  it("logs in verified users with valid credentials and rejects invalid credentials", async () => {
    const { app, sentOtps } = createTestApp();

    await registerAndVerifyUser(app, sentOtps, {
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
    const { app, sentOtps } = createTestApp();

    const verifyRes = await registerAndVerifyUser(app, sentOtps, {
      name: "Eve",
      email: "eve@example.com",
      password: "Password123!",
    });

    const initialRefresh = extractCookieValue(
      verifyRes.headers["set-cookie"],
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
    const { app, sentOtps } = createTestApp();

    const missingRes = await request(app).post("/api/auth/refresh");
    expect(missingRes.status).toBe(401);

    const verifyRes = await registerAndVerifyUser(app, sentOtps, {
      name: "Frank",
      email: "frank@example.com",
      password: "Password123!",
    });

    const accessToken = extractCookieValue(
      verifyRes.headers["set-cookie"],
      ACCESS_COOKIE_NAME,
    );

    const misuseRes = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", [`${REFRESH_COOKIE_NAME}=${accessToken}`]);
    expect(misuseRes.status).toBe(401);
  });

  it("protects /api/auth/me and authenticates via cookie or Bearer token", async () => {
    const { app, sentOtps } = createTestApp();

    const unauthenticated = await request(app).get("/api/auth/me");
    expect(unauthenticated.status).toBe(401);

    const invalidToken = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid-token");
    expect(invalidToken.status).toBe(401);

    const verifyRes = await registerAndVerifyUser(app, sentOtps, {
      name: "Carol",
      email: "carol@example.com",
      password: "Password123!",
    });

    const token = extractCookieValue(
      verifyRes.headers["set-cookie"],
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
    const { app, sentOtps } = createTestApp();

    const verifyRes = await registerAndVerifyUser(app, sentOtps, {
      name: "Dave",
      email: "dave@example.com",
      password: "Password123!",
    });

    const accessToken = extractCookieValue(
      verifyRes.headers["set-cookie"],
      ACCESS_COOKIE_NAME,
    );
    const refreshToken = extractCookieValue(
      verifyRes.headers["set-cookie"],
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

    const refreshAfterLogout = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", [`${REFRESH_COOKIE_NAME}=${refreshToken}`]);
    expect(refreshAfterLogout.status).toBe(401);
  });
});
