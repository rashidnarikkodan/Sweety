import { BadRequestError, ConflictError } from "../../../domain/errors";
import type { IRefreshTokenRepository } from "../../../domain/interfaces/refresh-token-repository.interface";
import type { IUserRepository } from "../../../domain/interfaces/user-repository.interface";
import { Email } from "../../../domain/value-objects/email.vo";
import type { AuthResultDTO, RegisterUserDTO } from "../../dtos/auth.dto";
import type { IRegisterUserUseCase } from "../../interfaces/auth-use-cases.interface";
import type { IPasswordHasher } from "../../interfaces/password-hasher.interface";
import type { ITokenService } from "../../interfaces/token-service.interface";
import { issueTokenPair } from "./issue-token-pair";

/**
 * Handles new user registration, password hashing, and token pair issuance.
 */
export class RegisterUserUseCase implements IRegisterUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(dto: RegisterUserDTO): Promise<AuthResultDTO> {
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
    });

    const tokens = await issueTokenPair(
      { userId: user.id, email: user.email },
      this.tokenService,
      this.refreshTokenRepository,
    );

    return {
      user: user.toJSON(),
      ...tokens,
    };
  }
}
