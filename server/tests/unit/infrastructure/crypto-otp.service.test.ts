import { describe, expect, it } from "vitest";
import { CryptoOtpService } from "../../../src/infrastructure/services/crypto-otp.service";

describe("CryptoOtpService", () => {
  it("generates 6-digit numeric OTP codes", () => {
    const service = new CryptoOtpService();

    for (let i = 0; i < 20; i += 1) {
      const otp = service.generateOtp();
      expect(otp).toMatch(/^\d{6}$/);
    }
  });

  it("hashes OTPs with SHA-256 and verifies in constant time", () => {
    const service = new CryptoOtpService();
    const hash = service.hashOtp("482910");

    expect(hash).toHaveLength(64);
    expect(service.verifyOtpHash("482910", hash)).toBe(true);
    expect(service.verifyOtpHash("482911", hash)).toBe(false);
    expect(service.verifyOtpHash("482910", "invalid-hex")).toBe(false);
  });
});
