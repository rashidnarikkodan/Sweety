import { createHash, randomInt, timingSafeEqual } from "node:crypto";
import type { IOtpService } from "../../application/interfaces/otp-service.interface";
import { OTP_LENGTH } from "../../shared/constants/auth.constants";

/**
 * Cryptographic 6-digit OTP generator and SHA-256 constant-time verifier.
 */
export class CryptoOtpService implements IOtpService {
  generateOtp(): string {
    const min = 10 ** (OTP_LENGTH - 1);
    const max = 10 ** OTP_LENGTH;
    return String(randomInt(min, max));
  }

  hashOtp(otp: string): string {
    return createHash("sha256").update(otp).digest("hex");
  }

  verifyOtpHash(otp: string, expectedHash: string): boolean {
    const actualHash = this.hashOtp(otp);
    const actualBuffer = Buffer.from(actualHash, "hex");
    const expectedBuffer = Buffer.from(expectedHash, "hex");

    if (actualBuffer.length !== expectedBuffer.length) {
      return false;
    }

    return timingSafeEqual(actualBuffer, expectedBuffer);
  }
}
