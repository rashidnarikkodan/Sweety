import cookieParser from "cookie-parser";
import express, { Router } from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import type { IEmailService } from "../../src/application/interfaces/email-service.interface";
import { createAuthModule } from "../../src/container/auth.container";
import { createReadingsModule } from "../../src/container/readings.container";
import { createReportsModule } from "../../src/container/reports.container";
import { BcryptPasswordHasher } from "../../src/infrastructure/services/bcrypt-password-hasher.service";
import { CryptoOtpService } from "../../src/infrastructure/services/crypto-otp.service";
import { JwtTokenService } from "../../src/infrastructure/services/jwt-token.service";
import { errorHandler } from "../../src/presentation/middlewares/error-handler.middleware";
import { notFoundHandler } from "../../src/presentation/middlewares/not-found";
import { ACCESS_COOKIE_NAME } from "../../src/shared/constants/auth.constants";
import { InMemoryOtpRepository } from "../helpers/in-memory-otp.repository";
import { InMemoryReadingRepository } from "../helpers/in-memory-reading.repository";
import { InMemoryRefreshTokenRepository } from "../helpers/in-memory-refresh-token.repository";
import { InMemoryUserRepository } from "../helpers/in-memory-user.repository";

const TODAY = "2026-12-13";

const createTestApp = () => {
  const userRepository = new InMemoryUserRepository();
  const otpRepository = new InMemoryOtpRepository();
  const refreshTokenRepository = new InMemoryRefreshTokenRepository();
  const readingRepository = new InMemoryReadingRepository();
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
    otpCooldownMs: 0,
    authRateLimiter: (_req, _res, next) => next(),
  });

  const getTodayDate = () => TODAY;
  const readingsModule = createReadingsModule({
    readingRepository,
    authMiddleware: authModule.authMiddleware,
    getTodayDate,
  });
  const reportsModule = createReportsModule({
    readingRepository,
    authMiddleware: authModule.authMiddleware,
    getTodayDate,
  });

  const apiRouter = Router();
  apiRouter.use("/auth", authModule.authRouter);
  apiRouter.use("/readings", readingsModule.readingRouter);
  apiRouter.use("/reports", reportsModule.reportRouter);

  const app = express();
  app.use(cookieParser());
  app.use(express.json());
  app.use("/api", apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, sentOtps };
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

const createAuthenticatedUserCookie = async (
  app: ReturnType<typeof createTestApp>["app"],
  sentOtps: Map<string, string>,
  email: string,
) => {
  await request(app).post("/api/auth/register").send({
    name: "Test User",
    email,
    password: "Password123!",
  });

  const otp = sentOtps.get(email.toLowerCase());
  const verifyRes = await request(app).post("/api/auth/verify-otp").send({
    email,
    otp,
  });

  return extractCookieValue(
    verifyRes.headers["set-cookie"],
    ACCESS_COOKIE_NAME,
  );
};

describe("Readings & Reports API integration tests", () => {
  it("rejects unauthenticated requests to readings and reports", async () => {
    const { app } = createTestApp();

    const readingsRes = await request(app).get("/api/readings");
    expect(readingsRes.status).toBe(401);

    const reportsRes = await request(app).get("/api/reports/daily");
    expect(reportsRes.status).toBe(401);
  });

  it("enforces all glucose reading validation rules and exact messages", async () => {
    const { app, sentOtps } = createTestApp();
    const cookie = await createAuthenticatedUserCookie(
      app,
      sentOtps,
      "user1@example.com",
    );

    const missingValue = await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: TODAY, slot: "morning_fasting" });
    expect(missingValue.status).toBe(400);
    expect(missingValue.body.message).toBe("Please enter a glucose value.");

    const decimalValue = await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: TODAY, slot: "morning_fasting", value: 112.5 });
    expect(decimalValue.status).toBe(400);
    expect(decimalValue.body.message).toBe(
      "Glucose value must be a whole number.",
    );

    const lowValue = await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: TODAY, slot: "morning_fasting", value: 39 });
    expect(lowValue.status).toBe(400);
    expect(lowValue.body.message).toBe(
      "Value must be between 40 and 600 mg/dl.",
    );

    const highValue = await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: TODAY, slot: "morning_fasting", value: 601 });
    expect(highValue.status).toBe(400);
    expect(highValue.body.message).toBe(
      "Value must be between 40 and 600 mg/dl.",
    );

    const futureDate = await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: "2026-12-14", slot: "morning_fasting", value: 110 });
    expect(futureDate.status).toBe(400);
    expect(futureDate.body.message).toBe("Date cannot be in the future.");
  });

  it("prevents duplicate slots and fifth reading on same date", async () => {
    const { app, sentOtps } = createTestApp();
    const cookie = await createAuthenticatedUserCookie(
      app,
      sentOtps,
      "slots@example.com",
    );

    const first = await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: TODAY, slot: "morning_fasting", value: 94 });
    expect(first.status).toBe(201);

    const duplicate = await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: TODAY, slot: "morning_fasting", value: 98 });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.message).toBe(
      "You already have a Morning (fasting) reading for this date.",
    );

    await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: TODAY, slot: "after_breakfast", value: 130 });
    await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: TODAY, slot: "after_lunch", value: 128 });
    await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: TODAY, slot: "after_dinner", value: 115 });

    const fifth = await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: TODAY, slot: "morning_fasting", value: 99 });
    expect([400, 409]).toContain(fifth.status);
  });

  it("enforces user isolation and ownership across read, update, and delete", async () => {
    const { app, sentOtps } = createTestApp();
    const user1Cookie = await createAuthenticatedUserCookie(
      app,
      sentOtps,
      "owner@example.com",
    );
    const user2Cookie = await createAuthenticatedUserCookie(
      app,
      sentOtps,
      "other@example.com",
    );

    const createRes = await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${user1Cookie}`])
      .send({ readingDate: TODAY, slot: "morning_fasting", value: 96 });
    const readingId = createRes.body.data.reading.id;

    const otherList = await request(app)
      .get("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${user2Cookie}`]);
    expect(otherList.status).toBe(200);
    expect(otherList.body.data.readings).toHaveLength(0);

    const otherGet = await request(app)
      .get(`/api/readings/${readingId}`)
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${user2Cookie}`]);
    expect(otherGet.status).toBe(403);

    const otherPatch = await request(app)
      .patch(`/api/readings/${readingId}`)
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${user2Cookie}`])
      .send({ value: 110 });
    expect(otherPatch.status).toBe(403);

    const otherDelete = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${user2Cookie}`]);
    expect(otherDelete.status).toBe(403);

    // Owner deletes and can reuse the freed slot
    const ownerDelete = await request(app)
      .delete(`/api/readings/${readingId}`)
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${user1Cookie}`]);
    expect(ownerDelete.status).toBe(200);

    const recreate = await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${user1Cookie}`])
      .send({ readingDate: TODAY, slot: "morning_fasting", value: 101 });
    expect(recreate.status).toBe(201);
  });

  it("generates accurate daily, month-to-date, and previous-month reports", async () => {
    const { app, sentOtps } = createTestApp();
    const cookie = await createAuthenticatedUserCookie(
      app,
      sentOtps,
      "reports@example.com",
    );

    // Previous month (Nov 2026)
    await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: "2026-11-12", slot: "morning_fasting", value: 92 });
    await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: "2026-11-12", slot: "after_lunch", value: 135 });

    // Current month (Dec 2026)
    await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: "2026-12-03", slot: "morning_fasting", value: 100 });
    await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: TODAY, slot: "morning_fasting", value: 94 });
    await request(app)
      .post("/api/readings")
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`])
      .send({ readingDate: TODAY, slot: "after_breakfast", value: 139 });

    const dailyRes = await request(app)
      .get(`/api/reports/daily?date=${TODAY}`)
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`]);
    expect(dailyRes.status).toBe(200);
    expect(dailyRes.body.data.report).toMatchObject({
      date: TODAY,
      highest: 139,
      lowest: 94,
      average: 116.5,
      count: 2,
    });
    expect(dailyRes.body.data.report.readings).toHaveLength(2);

    const mtdRes = await request(app)
      .get(`/api/reports/month-to-date?date=${TODAY}`)
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`]);
    expect(mtdRes.status).toBe(200);
    expect(mtdRes.body.data.report).toEqual({
      date: TODAY,
      startDate: "2026-12-01",
      endDate: TODAY,
      highest: 139,
      lowest: 94,
      average: 111,
      count: 3,
    });

    const prevRes = await request(app)
      .get(`/api/reports/previous-month?date=${TODAY}`)
      .set("Cookie", [`${ACCESS_COOKIE_NAME}=${cookie}`]);
    expect(prevRes.status).toBe(200);
    expect(prevRes.body.data.report).toEqual({
      date: TODAY,
      startDate: "2026-11-01",
      endDate: "2026-11-30",
      highest: 135,
      lowest: 92,
      average: 113.5,
      count: 2,
    });
  });
});
