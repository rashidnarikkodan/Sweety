import { UnauthorizedError } from "../../../domain/errors";
import type { IUserRepository } from "../../../domain/interfaces/user-repository.interface";
import type { UserResponseDTO } from "../../dtos/auth.dto";
import type { IGetCurrentUserUseCase } from "../../interfaces/auth-use-cases.interface";

/**
 * Retrieves the currently authenticated user's profile.
 */
export class GetCurrentUserUseCase implements IGetCurrentUserUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(userId: string): Promise<UserResponseDTO> {
    const user = await this.userRepository.findById(userId);

    if (!user) {
      throw new UnauthorizedError("User not found");
    }

    return user.toJSON();
  }
}
