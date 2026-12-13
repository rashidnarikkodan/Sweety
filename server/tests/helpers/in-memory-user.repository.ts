import { randomUUID } from "node:crypto";
import { User } from "../../src/domain/entities/user.entity";
import { ConflictError } from "../../src/domain/errors";
import type {
  CreateUserInput,
  IUserRepository,
} from "../../src/domain/interfaces/user-repository.interface";

/**
 * In-memory implementation of IUserRepository for isolated tests.
 */
export class InMemoryUserRepository implements IUserRepository {
  private readonly users = new Map<string, User>();

  async findByEmail(email: string): Promise<User | null> {
    const normalized = email.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.email.toLowerCase() === normalized) {
        return user;
      }
    }
    return null;
  }

  async findById(id: string): Promise<User | null> {
    return this.users.get(id) ?? null;
  }

  async create(data: CreateUserInput): Promise<User> {
    const existing = await this.findByEmail(data.email);
    if (existing) {
      throw new ConflictError("Email is already registered");
    }

    const now = new Date();
    const user = new User({
      id: randomUUID(),
      name: data.name,
      email: data.email,
      password: data.password,
      isVerified: data.isVerified ?? false,
      createdAt: now,
      updatedAt: now,
    });

    this.users.set(user.id, user);
    return user;
  }

  async markEmailVerified(id: string): Promise<User | null> {
    const user = this.users.get(id);
    if (!user) {
      return null;
    }

    user.verifyEmail();
    return user;
  }
}
