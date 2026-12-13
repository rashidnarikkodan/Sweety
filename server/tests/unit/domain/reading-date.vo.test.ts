import { describe, expect, it } from "vitest";
import { BadRequestError } from "../../../src/domain/errors";
import { ReadingDate } from "../../../src/domain/value-objects/reading-date.vo";

describe("ReadingDate value object", () => {
  it("validates YYYY-MM-DD calendar dates and rejects impossible dates", () => {
    expect(ReadingDate.create("2026-12-13").value).toBe("2026-12-13");
    expect(() => ReadingDate.create("13-12-2026")).toThrow(BadRequestError);
    expect(() => ReadingDate.create("2026-02-30")).toThrow(BadRequestError);
  });

  it("rejects future dates", () => {
    expect(ReadingDate.ensureNotFuture("2026-12-13", "2026-12-13").value).toBe(
      "2026-12-13",
    );
    expect(() =>
      ReadingDate.ensureNotFuture("2026-12-14", "2026-12-13"),
    ).toThrow("Date cannot be in the future.");
  });

  it("computes month start and previous month range including year rollover", () => {
    expect(ReadingDate.getMonthStart("2026-12-13")).toBe("2026-12-01");
    expect(ReadingDate.getPreviousMonthRange("2026-03-15")).toEqual({
      startDate: "2026-02-01",
      endDate: "2026-02-28",
    });
    expect(ReadingDate.getPreviousMonthRange("2026-01-10")).toEqual({
      startDate: "2025-12-01",
      endDate: "2025-12-31",
    });
  });
});
