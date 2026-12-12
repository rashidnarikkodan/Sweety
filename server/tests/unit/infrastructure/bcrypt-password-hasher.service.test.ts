import { describe, expect, it } from "vitest";
import { BcryptPasswordHasher } from "../../../src/infrastructure/services/bcrypt-password-hasher.service";

describe("BcryptPasswordHasher", () => {
  it("produces salted bcrypt hashes that differ from plain text and each other", async () => {
    const hasher = new BcryptPasswordHasher(4);
    const hash1 = await hasher.hash("StrongPass123!");
    const hash2 = await hasher.hash("StrongPass123!");

    expect(hash1).not.toBe("StrongPass123!");
    expect(hash1).not.toBe(hash2);
    expect(hash1.startsWith("$2")).toBe(true);
  });

  it("verifies matching and non-matching passwords", async () => {
    const hasher = new BcryptPasswordHasher(4);
    const hash = await hasher.hash("StrongPass123!");

    await expect(hasher.compare("StrongPass123!", hash)).resolves.toBe(true);
    await expect(hasher.compare("WrongPass123!", hash)).resolves.toBe(false);
  });
});
