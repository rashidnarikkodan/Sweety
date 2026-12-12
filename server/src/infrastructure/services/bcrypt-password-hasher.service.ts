import bcrypt from "bcryptjs";
import type { IPasswordHasher } from "../../application/interfaces/password-hasher.interface";

/**
 * Bcrypt implementation of IPasswordHasher.
 */
export class BcryptPasswordHasher implements IPasswordHasher {
  constructor(private readonly saltRounds: number = 12) {}

  hash(plainText: string): Promise<string> {
    return bcrypt.hash(plainText, this.saltRounds);
  }

  compare(plainText: string, hashed: string): Promise<boolean> {
    return bcrypt.compare(plainText, hashed);
  }
}
