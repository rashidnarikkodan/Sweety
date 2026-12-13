import type { User } from "../entities/user.entity";

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  isVerified?: boolean;
}

/**
 * Repository contract for User persistence operations.
 */
export interface IUserRepository {
  findByEmail(email: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  create(data: CreateUserInput): Promise<User>;
  markEmailVerified(id: string): Promise<User | null>;
}
