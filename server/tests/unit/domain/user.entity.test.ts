import { describe, expect, it } from "vitest";
import { User } from "../../../src/domain/entities/user.entity";

describe("User entity", () => {
  const createSampleUser = (isVerified = false) => {
    const createdAt = new Date("2026-01-01T00:00:00.000Z");
    const updatedAt = new Date("2026-01-01T00:00:00.000Z");

    return new User({
      id: "user-1",
      name: "Alice",
      email: "alice@example.com",
      password: "hashed-password",
      isVerified,
      createdAt,
      updatedAt,
    });
  };

  it("exposes user properties via getters", () => {
    const user = createSampleUser();

    expect(user.id).toBe("user-1");
    expect(user.name).toBe("Alice");
    expect(user.email).toBe("alice@example.com");
    expect(user.password).toBe("hashed-password");
    expect(user.isVerified).toBe(false);
    expect(user.createdAt).toEqual(new Date("2026-01-01T00:00:00.000Z"));
    expect(user.updatedAt).toEqual(new Date("2026-01-01T00:00:00.000Z"));
  });

  it("updates name, email, and verification status", () => {
    const user = createSampleUser();
    const before = user.updatedAt.getTime();

    user.updateName("Alice Updated");
    expect(user.name).toBe("Alice Updated");
    expect(user.updatedAt.getTime()).toBeGreaterThan(before);

    user.updateEmail("alice.new@example.com");
    expect(user.email).toBe("alice.new@example.com");

    user.verifyEmail();
    expect(user.isVerified).toBe(true);
  });

  it("omits password from toJSON() and includes isVerified", () => {
    const user = createSampleUser(true);
    const serialized = user.toJSON();

    expect(serialized).toEqual({
      id: "user-1",
      name: "Alice",
      email: "alice@example.com",
      isVerified: true,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
    expect("password" in serialized).toBe(false);
  });
});
