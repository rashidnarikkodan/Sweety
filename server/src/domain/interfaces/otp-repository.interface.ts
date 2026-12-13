import type { EmailOtp } from "../entities/email-otp.entity";

export interface CreateEmailOtpInput {
  userId: string;
  otpHash: string;
  expiresAt: Date;
}

/**
 * Repository contract for email OTP persistence and verification tracking.
 */
export interface IOtpRepository {
  create(data: CreateEmailOtpInput): Promise<EmailOtp>;
  findLatestActiveByUserId(userId: string): Promise<EmailOtp | null>;
  incrementAttempts(id: string): Promise<void>;
  markConsumed(id: string): Promise<void>;
  invalidateAllForUser(userId: string): Promise<void>;
}
