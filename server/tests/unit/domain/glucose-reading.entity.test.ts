import { describe, expect, it } from "vitest";
import { GlucoseReading } from "../../../src/domain/entities/glucose-reading.entity";
import { BadRequestError } from "../../../src/domain/errors";

describe("GlucoseReading entity", () => {
  it("validates integer glucose values between 40 and 600 inclusive", () => {
    expect(GlucoseReading.validateValue(40)).toBe(40);
    expect(GlucoseReading.validateValue(600)).toBe(600);
    expect(GlucoseReading.validateValue(115)).toBe(115);

    expect(() => GlucoseReading.validateValue(undefined)).toThrow(
      "Please enter a glucose value.",
    );
    expect(() => GlucoseReading.validateValue(null)).toThrow(
      "Please enter a glucose value.",
    );
    expect(() => GlucoseReading.validateValue("")).toThrow(
      "Please enter a glucose value.",
    );
    expect(() => GlucoseReading.validateValue(120.5)).toThrow(
      "Glucose value must be a whole number.",
    );
    expect(() => GlucoseReading.validateValue(39)).toThrow(
      "Value must be between 40 and 600 mg/dl.",
    );
    expect(() => GlucoseReading.validateValue(601)).toThrow(
      "Value must be between 40 and 600 mg/dl.",
    );
    expect(() => GlucoseReading.validateValue(39)).toThrow(BadRequestError);
  });

  it("checks ownership and updates fields cleanly", () => {
    const reading = new GlucoseReading({
      id: "r-1",
      userId: "user-1",
      readingDate: "2026-12-10",
      slot: "morning_fasting",
      value: 98,
      createdAt: new Date("2026-12-10T06:00:00.000Z"),
      updatedAt: new Date("2026-12-10T06:00:00.000Z"),
    });

    expect(reading.isOwnedBy("user-1")).toBe(true);
    expect(reading.isOwnedBy("user-2")).toBe(false);

    reading.update({ slot: "after_breakfast", value: 132 });
    expect(reading.slot).toBe("after_breakfast");
    expect(reading.value).toBe(132);
  });
});
