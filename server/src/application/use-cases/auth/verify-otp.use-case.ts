import { BadRequestError, TooManyRequestsError } from "../../../domain/errors";
import type { IOtpRepository } from "../../../domain/interfaces/otp-repository.interface";
import type { IRefreshTokenRepository } from "../../../domain/interfaces/refresh-token-repository.interface";
import type { IUserRepository } from "../../../domain/interfaces/user-repository.interface";
import { Email } from "../../../domain/value-objects/email.vo";
import { MAX_OTP_ATTEMPTS } from "../../../shared/constants/auth.constants";
import type { AuthResultDTO, VerifyOtpDTO } from "../../dtos/auth.dto";
import type { IVerifyOtpUseCase } from "../../interfaces/auth-use-cases.interface";
import type { IOtpService } from "../../interfaces/otp-service.interface";
import type { ITokenService } from "../../interfaces/token-service.interface";
import { issueTokenPair } from "./issue-token-pair";

/**
 * Verifies a user's email OTP, marks the account verified, and issues tokens.
 */
export class VerifyOtpUseCase implements IVerifyOtpUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly otpRepository: IOtpRepository,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly otpService: IOtpService,
    private readonly tokenService: ITokenService,
    private readonly maxAttempts: number = MAX_OTP_ATTEMPTS,
  ) {}

  async execute(dto: VerifyOtpDTO): Promise<AuthResultDTO> {
    const email = Email.create(dto.email);
    const user = await this.userRepository.findByEmail(email.value);

    if (!user) {
      throw new BadRequestError("Invalid verification code or email");
    }

    if (user.isVerified) {
      throw new BadRequestError("Email is already verified");
    }

    const otpRecord = await this.otpRepository.findLatestActiveByUserId(
      user.id,
    );
    if (!otpRecord) {
      throw new BadRequestError(
        "No active verification code found. Please request a new code.",
      );
    }

    if (otpRecord.isExpired()) {
      throw new BadRequestError(
        "Verification code has expired. Please request a new code.",
      );
    }

    if (otpRecord.hasExceededAttempts(this.maxAttempts)) {
      throw new TooManyRequestsError(
        "Too many invalid attempts. Please request a new code.",
      );
    }

    const isValid = this.otpService.verifyOtpHash(
      dto.otp.trim(),
      otpRecord.otpHash,
    );

    if (!isValid) {
      await this.otpRepository.incrementAttempts(otpRecord.id);
      throw new BadRequestError("Invalid verification code");
    }

    await this.otpRepository.markConsumed(otpRecord.id);
    const verifiedUser =
      (await this.userRepository.markEmailVerified(user.id)) ?? user;

    const tokens = await issueTokenPair(
      { userId: verifiedUser.id, email: verifiedUser.email },
      this.tokenService,
      this.refreshTokenRepository,
    );

    return {
      user: verifiedUser.toJSON(),
      ...tokens,
    };
  }
}
