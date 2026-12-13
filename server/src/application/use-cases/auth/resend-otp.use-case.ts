import { BadRequestError, TooManyRequestsError } from "../../../domain/errors";
import type { IOtpRepository } from "../../../domain/interfaces/otp-repository.interface";
import type { IUserRepository } from "../../../domain/interfaces/user-repository.interface";
import { Email } from "../../../domain/value-objects/email.vo";
import { OTP_RESEND_COOLDOWN_MS } from "../../../shared/constants/auth.constants";
import type { ResendOtpDTO } from "../../dtos/auth.dto";
import type { IResendOtpUseCase } from "../../interfaces/auth-use-cases.interface";
import type { IEmailService } from "../../interfaces/email-service.interface";
import type { IOtpService } from "../../interfaces/otp-service.interface";
import { issueAndSendOtp } from "./issue-and-send-otp";

/**
 * Issues and emails a fresh OTP code for an unverified user account.
 */
export class ResendOtpUseCase implements IResendOtpUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly otpRepository: IOtpRepository,
    private readonly otpService: IOtpService,
    private readonly emailService: IEmailService,
    private readonly otpExpiresMinutes: number = 10,
    private readonly cooldownMs: number = OTP_RESEND_COOLDOWN_MS,
  ) {}

  async execute(dto: ResendOtpDTO): Promise<void> {
    const email = Email.create(dto.email);
    const user = await this.userRepository.findByEmail(email.value);

    // Return silently for unknown emails to prevent account enumeration.
    if (!user) {
      return;
    }

    if (user.isVerified) {
      throw new BadRequestError("Email is already verified");
    }

    const latestOtp = await this.otpRepository.findLatestActiveByUserId(
      user.id,
    );
    if (
      latestOtp &&
      Date.now() - latestOtp.createdAt.getTime() < this.cooldownMs
    ) {
      throw new TooManyRequestsError(
        "Please wait before requesting a new verification code",
      );
    }

    await issueAndSendOtp(
      user,
      this.otpRepository,
      this.otpService,
      this.emailService,
      this.otpExpiresMinutes,
    );
  }
}
