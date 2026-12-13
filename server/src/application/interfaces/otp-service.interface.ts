/**
 * Port for OTP generation, hashing, and constant-time verification.
 */
export interface IOtpService {
  generateOtp(): string;
  hashOtp(otp: string): string;
  verifyOtpHash(otp: string, expectedHash: string): boolean;
}
