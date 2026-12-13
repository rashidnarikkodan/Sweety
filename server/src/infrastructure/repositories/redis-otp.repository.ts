import { randomUUID } from "node:crypto";
import type Redis from "ioredis";
import { EmailOtp } from "../../domain/entities/email-otp.entity";
import type {
  CreateEmailOtpInput,
  IOtpRepository,
} from "../../domain/interfaces/otp-repository.interface";

interface StoredEmailOtp {
  id: string;
  userId: string;
  otpHash: string;
  expiresAt: string;
  attempts: number;
  consumedAt: string | null;
  createdAt: string;
}

const USER_OTP_KEY_PREFIX = "otp:email:user:";
const ID_OTP_KEY_PREFIX = "otp:email:id:";

/**
 * Redis-backed implementation of IOtpRepository with automatic TTL expiration.
 */
export class RedisOtpRepository implements IOtpRepository {
  constructor(private readonly redis: Redis) {}

  async create(data: CreateEmailOtpInput): Promise<EmailOtp> {
    const id = randomUUID();
    const createdAt = new Date();
    const ttlMs = Math.max(1, data.expiresAt.getTime() - Date.now());

    const payload: StoredEmailOtp = {
      id,
      userId: data.userId,
      otpHash: data.otpHash,
      expiresAt: data.expiresAt.toISOString(),
      attempts: 0,
      consumedAt: null,
      createdAt: createdAt.toISOString(),
    };

    await this.redis
      .multi()
      .set(this.userKey(data.userId), JSON.stringify(payload), "PX", ttlMs)
      .set(this.idKey(id), data.userId, "PX", ttlMs)
      .exec();

    return this.toEntity(payload);
  }

  async findLatestActiveByUserId(userId: string): Promise<EmailOtp | null> {
    const raw = await this.redis.get(this.userKey(userId));
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as StoredEmailOtp;
    if (parsed.consumedAt !== null) {
      return null;
    }

    return this.toEntity(parsed);
  }

  async incrementAttempts(id: string): Promise<void> {
    const userId = await this.redis.get(this.idKey(id));
    if (!userId) {
      return;
    }

    const key = this.userKey(userId);
    const [raw, remainingTtlMs] = await Promise.all([
      this.redis.get(key),
      this.redis.pttl(key),
    ]);

    if (!raw) {
      return;
    }

    const parsed = JSON.parse(raw) as StoredEmailOtp;
    if (parsed.id !== id) {
      return;
    }

    parsed.attempts += 1;
    const ttlMs = remainingTtlMs > 0 ? remainingTtlMs : 1;
    await this.redis.set(key, JSON.stringify(parsed), "PX", ttlMs);
  }

  async markConsumed(id: string): Promise<void> {
    const idKey = this.idKey(id);
    const userId = await this.redis.get(idKey);

    if (!userId) {
      return;
    }

    const userKey = this.userKey(userId);
    const raw = await this.redis.get(userKey);
    if (raw) {
      const parsed = JSON.parse(raw) as StoredEmailOtp;
      if (parsed.id === id) {
        await this.redis.del(userKey, idKey);
        return;
      }
    }

    await this.redis.del(idKey);
  }

  async invalidateAllForUser(userId: string): Promise<void> {
    const userKey = this.userKey(userId);
    const raw = await this.redis.get(userKey);

    if (!raw) {
      return;
    }

    const parsed = JSON.parse(raw) as StoredEmailOtp;
    await this.redis.del(userKey, this.idKey(parsed.id));
  }

  private userKey(userId: string): string {
    return `${USER_OTP_KEY_PREFIX}${userId}`;
  }

  private idKey(id: string): string {
    return `${ID_OTP_KEY_PREFIX}${id}`;
  }

  private toEntity(payload: StoredEmailOtp): EmailOtp {
    return new EmailOtp({
      id: payload.id,
      userId: payload.userId,
      otpHash: payload.otpHash,
      expiresAt: new Date(payload.expiresAt),
      attempts: payload.attempts,
      consumedAt: payload.consumedAt ? new Date(payload.consumedAt) : null,
      createdAt: new Date(payload.createdAt),
    });
  }
}
