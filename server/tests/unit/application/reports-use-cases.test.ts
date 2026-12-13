import { describe, expect, it } from "vitest";
import { CreateReadingUseCase } from "../../../src/application/use-cases/readings/create-reading.use-case";
import { GetDailyReportUseCase } from "../../../src/application/use-cases/reports/get-daily-report.use-case";
import { GetMonthToDateReportUseCase } from "../../../src/application/use-cases/reports/get-month-to-date-report.use-case";
import { GetPreviousMonthReportUseCase } from "../../../src/application/use-cases/reports/get-previous-month-report.use-case";
import { InMemoryReadingRepository } from "../../helpers/in-memory-reading.repository";

const TODAY = "2026-12-15";
const getToday = () => TODAY;

describe("Reports use cases", () => {
  it("computes daily, month-to-date, and previous-month reports with 1-decimal rounding", async () => {
    const repo = new InMemoryReadingRepository();
    const createReading = new CreateReadingUseCase(repo, getToday);

    // Previous month (November 2026)
    await createReading.execute({
      userId: "user-1",
      readingDate: "2026-11-10",
      slot: "morning_fasting",
      value: 90,
    });
    await createReading.execute({
      userId: "user-1",
      readingDate: "2026-11-25",
      slot: "after_lunch",
      value: 141,
    });

    // Current month before selected date
    await createReading.execute({
      userId: "user-1",
      readingDate: "2026-12-01",
      slot: "morning_fasting",
      value: 100,
    });

    // Selected date (2026-12-10)
    await createReading.execute({
      userId: "user-1",
      readingDate: "2026-12-10",
      slot: "morning_fasting",
      value: 95,
    });
    await createReading.execute({
      userId: "user-1",
      readingDate: "2026-12-10",
      slot: "after_breakfast",
      value: 140,
    });
    await createReading.execute({
      userId: "user-1",
      readingDate: "2026-12-10",
      slot: "after_lunch",
      value: 121,
    });

    // After selected date (excluded from MTD for 2026-12-10)
    await createReading.execute({
      userId: "user-1",
      readingDate: "2026-12-15",
      slot: "morning_fasting",
      value: 200,
    });

    // Another user's reading (excluded)
    await createReading.execute({
      userId: "user-2",
      readingDate: "2026-12-10",
      slot: "morning_fasting",
      value: 500,
    });

    const dailyReport = await new GetDailyReportUseCase(repo, getToday).execute(
      "user-1",
      "2026-12-10",
    );
    expect(dailyReport).toMatchObject({
      date: "2026-12-10",
      startDate: "2026-12-10",
      endDate: "2026-12-10",
      highest: 140,
      lowest: 95,
      average: 118.7,
      count: 3,
    });
    expect(dailyReport.readings).toHaveLength(3);

    const mtdReport = await new GetMonthToDateReportUseCase(
      repo,
      getToday,
    ).execute("user-1", "2026-12-10");
    expect(mtdReport).toEqual({
      date: "2026-12-10",
      startDate: "2026-12-01",
      endDate: "2026-12-10",
      highest: 140,
      lowest: 95,
      average: 114,
      count: 4,
    });

    const prevMonthReport = await new GetPreviousMonthReportUseCase(
      repo,
      getToday,
    ).execute("user-1", "2026-12-10");
    expect(prevMonthReport).toEqual({
      date: "2026-12-10",
      startDate: "2026-11-01",
      endDate: "2026-11-30",
      highest: 141,
      lowest: 90,
      average: 115.5,
      count: 2,
    });

    const emptyReport = await new GetDailyReportUseCase(repo, getToday).execute(
      "user-1",
      "2026-12-05",
    );
    expect(emptyReport).toEqual({
      date: "2026-12-05",
      startDate: "2026-12-05",
      endDate: "2026-12-05",
      highest: null,
      lowest: null,
      average: null,
      count: 0,
      readings: [],
    });
  });
});
