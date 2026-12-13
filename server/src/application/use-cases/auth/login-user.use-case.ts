import { ForbiddenError, UnauthorizedError } from "../../../domain/errors";
import type { IRefreshTokenRepository } from "../../../domain/interfaces/refresh-token-repository.interface";
import type { IUserRepository } from "../../../domain/interfaces/user-repository.interface";
import { Email } from "../../../domain/value-objects/email.vo";
import type { AuthResultDTO, LoginUserDTO } from "../../dtos/auth.dto";
import type { ILoginUserUseCase } from "../../interfaces/auth-use-cases.interface";
import type { IPasswordHasher } from "../../interfaces/password-hasher.interface";
import type { ITokenService } from "../../interfaces/token-service.interface";
import { issueTokenPair } from "./issue-token-pair";

/**
 * Authenticates a verified user with email and password and issues a token pair.
 */
export class LoginUserUseCase implements ILoginUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly refreshTokenRepository: IRefreshTokenRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService,
  ) {}

  async execute(dto: LoginUserDTO): Promise<AuthResultDTO> {
    const email = Email.create(dto.email);
    const user = await this.userRepository.findByEmail(email.value);

    if (!user) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const isPasswordValid = await this.passwordHasher.compare(
      dto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedError("Invalid email or password");
    }

    if (!user.isVerified) {
      throw new ForbiddenError("Please verify your email before signing in");
    }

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
