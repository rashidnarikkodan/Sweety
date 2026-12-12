import { describe, expect, it } from "vitest";
import { BadRequestError } from "../../../src/domain/errors";
import { Email } from "../../../src/domain/value-objects/email.vo";

describe("Email value object", () => {
  it("trims and lowercases valid email addresses", () => {
    const email = Email.create("  Alice.Smith+1@Example.COM  ");
    expect(email.value).toBe("alice.smith+1@example.com");
  });

  it.each(["", "   ", "plainaddress", "@example.com", "user@", "user@domain"])(
    "throws BadRequestError for invalid email %j",
    (invalidEmail) => {
      expect(() => Email.create(invalidEmail)).toThrow(BadRequestError);
    },
  );

  it("compares equality by normalized email value", () => {
    const first = Email.create("USER@Example.com");
    const second = Email.create(" user@example.com ");
    const other = Email.create("other@example.com");

    expect(first.equals(second)).toBe(true);
    expect(first.equals(other)).toBe(false);
  });
});
