import { describe, expect, it, vi } from "vitest";
import { GetCurrentUserUseCase } from "../../../src/application/use-cases/auth/get-current-user.use-case";
import { User } from "../../../src/domain/entities/user.entity";
import { UnauthorizedError } from "../../../src/domain/errors";
import type { IUserRepository } from "../../../src/domain/interfaces/user-repository.interface";

const createMocks = () => {
  const userRepository: IUserRepository = {
    findByEmail: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    markEmailVerified: vi.fn(),
  };

  const useCase = new GetCurrentUserUseCase(userRepository);
  return { useCase, userRepository };
};

describe("GetCurrentUserUseCase", () => {
  it("returns serialized user without password when found", async () => {
    const { useCase, userRepository } = createMocks();
    const now = new Date();
    const user = new User({
      id: "user-1",
      name: "Carol",
      email: "carol@example.com",
      password: "hashed-password",
      createdAt: now,
      updatedAt: now,
    });

    vi.mocked(userRepository.findById).mockResolvedValue(user);

    const result = await useCase.execute("user-1");

    expect(userRepository.findById).toHaveBeenCalledWith("user-1");
    expect(result).toEqual(user.toJSON());
    expect("password" in result).toBe(false);
  });

  it("throws UnauthorizedError when user does not exist", async () => {
    const { useCase, userRepository } = createMocks();
    vi.mocked(userRepository.findById).mockResolvedValue(null);

    await expect(useCase.execute("missing-id")).rejects.toThrow(
      UnauthorizedError,
    );
  });
});
