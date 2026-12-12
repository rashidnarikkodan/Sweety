import type { Pool } from "pg";
import { User } from "../../domain/entities/user.entity";
import { ConflictError } from "../../domain/errors";
import type {
  CreateUserInput,
  IUserRepository,
} from "../../domain/interfaces/user-repository.interface";

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  created_at: Date;
  updated_at: Date;
}

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: string }).code === "23505";

/**
 * PostgreSQL implementation of IUserRepository.
 */
export class PgUserRepository implements IUserRepository {
  constructor(private readonly db: Pool) {}

  async findByEmail(email: string): Promise<User | null> {
    const query = `
      SELECT id, name, email, password_hash, created_at, updated_at
      FROM users
      WHERE LOWER(email) = LOWER($1)
      LIMIT 1
    `;
    const result = await this.db.query<UserRow>(query, [email]);
    const row = result.rows[0];
    return row ? this.toEntity(row) : null;
  }

  async findById(id: string): Promise<User | null> {
    const query = `
      SELECT id, name, email, password_hash, created_at, updated_at
      FROM users
      WHERE id = $1
      LIMIT 1
    `;
    const result = await this.db.query<UserRow>(query, [id]);
    const row = result.rows[0];
    return row ? this.toEntity(row) : null;
  }

  async create(data: CreateUserInput): Promise<User> {
    const query = `
      INSERT INTO users (name, email, password_hash)
      VALUES ($1, $2, $3)
      RETURNING id, name, email, password_hash, created_at, updated_at
    `;

    try {
      const result = await this.db.query<UserRow>(query, [
        data.name,
        data.email,
        data.password,
      ]);
      return this.toEntity(result.rows[0]);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictError("Email is already registered");
      }
      throw error;
    }
  }

  private toEntity(row: UserRow): User {
    return new User({
      id: row.id,
      name: row.name,
      email: row.email,
      password: row.password_hash,
      createdAt: new Date(row.created_at),
      updatedAt: new Date(row.updated_at),
    });
  }
}
