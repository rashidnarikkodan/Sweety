import { BadRequestError } from "../errors";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Value Object representing a validated, normalized email address.
 */
export class Email {
  private readonly normalizedValue: string;

  private constructor(value: string) {
    this.normalizedValue = value;
  }

  static create(raw: string): Email {
    const normalized = raw.trim().toLowerCase();
    if (!normalized || !EMAIL_REGEX.test(normalized)) {
      throw new BadRequestError("Invalid email address");
    }
    return new Email(normalized);
  }

  get value(): string {
    return this.normalizedValue;
  }

  equals(other: Email): boolean {
    return this.normalizedValue === other.normalizedValue;
  }
}
