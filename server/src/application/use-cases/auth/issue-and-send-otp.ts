import type { User } from "../../../domain/entities/user.entity";
import type { IOtpRepository } from "../../../domain/interfaces/otp-repository.interface";
import type { IEmailService } from "../../interfaces/email-service.interface";
import type { IOtpService } from "../../interfaces/otp-service.interface";

/**
 * Invalidates prior active OTPs, persists a hashed 6-digit OTP, and emails it.
 */
export async function issueAndSendOtp(
  user: User,
  otpRepository: IOtpRepository,
  otpService: IOtpService,
  emailService: IEmailService,
  expiresInMinutes: number,
): Promise<void> {
  await otpRepository.invalidateAllForUser(user.id);

  const otp = otpService.generateOtp();
  const otpHash = otpService.hashOtp(otp);
  const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);

  await otpRepository.create({
    userId: user.id,
    otpHash,
    expiresAt,
  });

  await emailService.sendOtpEmail({
    to: user.email,
    name: user.name,
    otp,
    expiresInMinutes,
  });
}
