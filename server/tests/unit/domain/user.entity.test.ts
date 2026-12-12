import { describe, expect, it } from "vitest";
import { User } from "../../../src/domain/entities/user.entity";

describe("User entity", () => {
  const createSampleUser = () => {
    const createdAt = new Date("2026-01-01T00:00:00.000Z");
    const updatedAt = new Date("2026-01-01T00:00:00.000Z");

    return new User({
      id: "user-1",
      name: "Alice",
      email: "alice@example.com",
      password: "hashed-password",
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
    expect(user.createdAt).toEqual(new Date("2026-01-01T00:00:00.000Z"));
    expect(user.updatedAt).toEqual(new Date("2026-01-01T00:00:00.000Z"));
  });

  it("updates name and refreshes updatedAt", () => {
    const user = createSampleUser();
    const before = user.updatedAt.getTime();

    user.updateName("Alice Updated");

    expect(user.name).toBe("Alice Updated");
    expect(user.updatedAt.getTime()).toBeGreaterThan(before);
  });

  it("updates email and refreshes updatedAt", () => {
    const user = createSampleUser();
    const before = user.updatedAt.getTime();

    user.updateEmail("alice.new@example.com");

    expect(user.email).toBe("alice.new@example.com");
    expect(user.updatedAt.getTime()).toBeGreaterThan(before);
  });

  it("omits password from toJSON()", () => {
    const user = createSampleUser();
    const serialized = user.toJSON();

    expect(serialized).toEqual({
      id: "user-1",
      name: "Alice",
      email: "alice@example.com",
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
    expect("password" in serialized).toBe(false);
  });
});
