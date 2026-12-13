import { BadRequestError, ConflictError } from "../../../domain/errors";
import type { IOtpRepository } from "../../../domain/interfaces/otp-repository.interface";
import type { IUserRepository } from "../../../domain/interfaces/user-repository.interface";
import { Email } from "../../../domain/value-objects/email.vo";
import type { RegisterResultDTO, RegisterUserDTO } from "../../dtos/auth.dto";
import type { IRegisterUserUseCase } from "../../interfaces/auth-use-cases.interface";
import type { IEmailService } from "../../interfaces/email-service.interface";
import type { IOtpService } from "../../interfaces/otp-service.interface";
import type { IPasswordHasher } from "../../interfaces/password-hasher.interface";
import { issueAndSendOtp } from "./issue-and-send-otp";

/**
 * Handles new user registration, password hashing, and initial OTP dispatch.
 */
export class RegisterUserUseCase implements IRegisterUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly otpRepository: IOtpRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly otpService: IOtpService,
    private readonly emailService: IEmailService,
    private readonly otpExpiresMinutes: number = 10,
  ) {}

  async execute(dto: RegisterUserDTO): Promise<RegisterResultDTO> {
    const trimmedName = dto.name.trim();
    if (!trimmedName) {
      throw new BadRequestError("Name is required");
    }

    const email = Email.create(dto.email);
    const existingUser = await this.userRepository.findByEmail(email.value);

    if (existingUser) {
      throw new ConflictError("Email is already registered");
    }

    const hashedPassword = await this.passwordHasher.hash(dto.password);
    const user = await this.userRepository.create({
      name: trimmedName,
      email: email.value,
      password: hashedPassword,
      isVerified: false,
    });

    await issueAndSendOtp(
      user,
      this.otpRepository,
      this.otpService,
      this.emailService,
      this.otpExpiresMinutes,
    );

    return {
      user: user.toJSON(),
      requiresVerification: true,
    };
  }
}
