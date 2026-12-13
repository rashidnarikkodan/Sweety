import { describe, expect, it } from "vitest";
import {
  loginSchema,
  registerSchema,
  resendOtpSchema,
  verifyOtpSchema,
} from "../../../src/presentation/validators/auth.validator";

describe("Auth Zod validators", () => {
  describe("registerSchema", () => {
    it("accepts and trims valid registration input", () => {
      const result = registerSchema.safeParse({
        name: "  Alice Smith  ",
        email: "  alice@example.com  ",
        password: "Password123!",
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({
          name: "Alice Smith",
          email: "alice@example.com",
          password: "Password123!",
        });
      }
    });

    it("rejects short names, invalid emails, and short passwords", () => {
      expect(
        registerSchema.safeParse({
          name: "A",
          email: "alice@example.com",
          password: "Password123!",
        }).success,
      ).toBe(false);

      expect(
        registerSchema.safeParse({
          name: "Alice",
          email: "not-an-email",
          password: "Password123!",
        }).success,
      ).toBe(false);

      expect(
        registerSchema.safeParse({
          name: "Alice",
          email: "alice@example.com",
          password: "1234567",
        }).success,
      ).toBe(false);
    });
  });

  describe("loginSchema", () => {
    it("accepts and trims valid login input", () => {
      const result = loginSchema.safeParse({
        email: "  bob@example.com  ",
        password: "secret",
      });

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toEqual({
          email: "bob@example.com",
          password: "secret",
        });
      }
    });

    it("rejects invalid email or empty password", () => {
      expect(
        loginSchema.safeParse({
          email: "bad-email",
          password: "secret",
        }).success,
      ).toBe(false);

      expect(
        loginSchema.safeParse({
          email: "bob@example.com",
          password: "",
        }).success,
      ).toBe(false);
    });
  });

  describe("verifyOtpSchema and resendOtpSchema", () => {
    it("validates 6-digit OTP and email", () => {
      const valid = verifyOtpSchema.safeParse({
        email: "  alice@example.com  ",
        otp: " 123456 ",
      });
      expect(valid.success).toBe(true);
      if (valid.success) {
        expect(valid.data).toEqual({
          email: "alice@example.com",
          otp: "123456",
        });
      }

      expect(
        verifyOtpSchema.safeParse({
          email: "alice@example.com",
          otp: "12345",
        }).success,
      ).toBe(false);

      expect(
        verifyOtpSchema.safeParse({
          email: "alice@example.com",
          otp: "abcdef",
        }).success,
      ).toBe(false);

      expect(
        resendOtpSchema.safeParse({
          email: "alice@example.com",
        }).success,
      ).toBe(true);
    });
  });
});
