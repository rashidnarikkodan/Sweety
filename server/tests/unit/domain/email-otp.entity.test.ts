import { describe, expect, it } from "vitest";
import { EmailOtp } from "../../../src/domain/entities/email-otp.entity";

describe("EmailOtp entity", () => {
  it("tracks expiry, consumption, and attempt limits", () => {
    const now = new Date("2026-01-01T12:00:00.000Z");
    const otp = new EmailOtp({
      id: "otp-1",
      userId: "user-1",
      otpHash: "hash-1",
      expiresAt: new Date("2026-01-01T12:10:00.000Z"),
      attempts: 0,
      consumedAt: null,
      createdAt: now,
    });

    expect(otp.isConsumed()).toBe(false);
    expect(otp.isExpired(now)).toBe(false);
    expect(otp.hasExceededAttempts(2)).toBe(false);

    otp.incrementAttempts();
    otp.incrementAttempts();
    expect(otp.attempts).toBe(2);
    expect(otp.hasExceededAttempts(2)).toBe(true);

    expect(otp.isExpired(new Date("2026-01-01T12:10:00.000Z"))).toBe(true);

    otp.consume(new Date("2026-01-01T12:05:00.000Z"));
    expect(otp.isConsumed()).toBe(true);
  });
});
