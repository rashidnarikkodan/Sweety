import type Redis from "ioredis";
import { describe, expect, it, vi } from "vitest";
import { EmailOtp } from "../../../src/domain/entities/email-otp.entity";
import { RedisOtpRepository } from "../../../src/infrastructure/repositories/redis-otp.repository";

const createMockRedis = () => {
  const store = new Map<string, { value: string; ttlMs: number }>();

  const multiChain = {
    set: vi.fn((key: string, value: string, _mode: string, ttlMs: number) => {
      store.set(key, { value, ttlMs });
      return multiChain;
    }),
    exec: vi.fn(async () => []),
  };

  const redis = {
    multi: vi.fn(() => multiChain),
    get: vi.fn(async (key: string) => store.get(key)?.value ?? null),
    set: vi.fn(
      async (key: string, value: string, _mode: string, ttlMs: number) => {
        store.set(key, { value, ttlMs });
        return "OK";
      },
    ),
    pttl: vi.fn(async (key: string) => store.get(key)?.ttlMs ?? -2),
    del: vi.fn(async (...keys: string[]) => {
      let deleted = 0;
      for (const key of keys) {
        if (store.delete(key)) {
          deleted += 1;
        }
      }
      return deleted;
    }),
  } as unknown as Redis;

  return { redis, store, multiChain };
};

describe("RedisOtpRepository", () => {
  it("create stores user and id keys with TTL and returns EmailOtp entity", async () => {
    const { redis, store, multiChain } = createMockRedis();
    const repo = new RedisOtpRepository(redis);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    const created = await repo.create({
      userId: "user-1",
      otpHash: "hash-abc",
      expiresAt,
    });

    expect(created).toBeInstanceOf(EmailOtp);
    expect(created.userId).toBe("user-1");
    expect(created.otpHash).toBe("hash-abc");
    expect(created.attempts).toBe(0);
    expect(multiChain.exec).toHaveBeenCalledTimes(1);
    expect(store.has("otp:email:user:user-1")).toBe(true);
    expect(store.get(`otp:email:id:${created.id}`)?.value).toBe("user-1");
  });

  it("findLatestActiveByUserId returns EmailOtp when active and null when missing", async () => {
    const { redis } = createMockRedis();
    const repo = new RedisOtpRepository(redis);

    await expect(repo.findLatestActiveByUserId("user-1")).resolves.toBeNull();

    const created = await repo.create({
      userId: "user-1",
      otpHash: "hash-abc",
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    const found = await repo.findLatestActiveByUserId("user-1");
    expect(found?.id).toBe(created.id);
    expect(found?.otpHash).toBe("hash-abc");
  });

  it("incrementAttempts updates attempts while preserving remaining TTL", async () => {
    const { redis, store } = createMockRedis();
    const repo = new RedisOtpRepository(redis);

    const created = await repo.create({
      userId: "user-1",
      otpHash: "hash-abc",
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    const initialTtl = store.get("otp:email:user:user-1")?.ttlMs;
    await repo.incrementAttempts(created.id);

    const updated = await repo.findLatestActiveByUserId("user-1");
    expect(updated?.attempts).toBe(1);
    expect(store.get("otp:email:user:user-1")?.ttlMs).toBe(initialTtl);
  });

  it("markConsumed and invalidateAllForUser remove OTP keys from Redis", async () => {
    const { redis, store } = createMockRedis();
    const repo = new RedisOtpRepository(redis);

    const first = await repo.create({
      userId: "user-1",
      otpHash: "hash-1",
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });
    await repo.markConsumed(first.id);
    expect(store.size).toBe(0);

    await repo.create({
      userId: "user-2",
      otpHash: "hash-2",
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });
    await repo.invalidateAllForUser("user-2");
    expect(store.size).toBe(0);
  });
});
