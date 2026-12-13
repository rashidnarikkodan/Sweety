import { randomUUID } from "node:crypto";
import { EmailOtp } from "../../src/domain/entities/email-otp.entity";
import type {
  CreateEmailOtpInput,
  IOtpRepository,
} from "../../src/domain/interfaces/otp-repository.interface";

/**
 * In-memory implementation of IOtpRepository for isolated tests.
 */
export class InMemoryOtpRepository implements IOtpRepository {
  private readonly records: EmailOtp[] = [];

  async create(data: CreateEmailOtpInput): Promise<EmailOtp> {
    const record = new EmailOtp({
      id: randomUUID(),
      userId: data.userId,
      otpHash: data.otpHash,
      expiresAt: data.expiresAt,
      attempts: 0,
      consumedAt: null,
      createdAt: new Date(),
    });
    this.records.push(record);
    return record;
  }

  async findLatestActiveByUserId(userId: string): Promise<EmailOtp | null> {
    for (let i = this.records.length - 1; i >= 0; i -= 1) {
      const record = this.records[i];
      if (record.userId === userId && !record.isConsumed()) {
        return record;
      }
    }
    return null;
  }

  async incrementAttempts(id: string): Promise<void> {
    const record = this.records.find((item) => item.id === id);
    if (record) {
      record.incrementAttempts();
    }
  }

  async markConsumed(id: string): Promise<void> {
    const record = this.records.find((item) => item.id === id);
    if (record && !record.isConsumed()) {
      record.consume();
    }
  }

  async invalidateAllForUser(userId: string): Promise<void> {
    for (const record of this.records) {
      if (record.userId === userId && !record.isConsumed()) {
        record.consume();
      }
    }
  }
}
