import type { IReadingRepository } from "../../../domain/interfaces/reading-repository.interface";
import { ReadingDate } from "../../../domain/value-objects/reading-date.vo";
import type { DailyReportDTO } from "../../dtos/report.dto";
import type { IGetDailyReportUseCase } from "../../interfaces/report-use-cases.interface";
import { calculateReportStatistics } from "./calculate-report-summary";

/**
 * Generates the daily glucose report for the selected calendar date.
 */
export class GetDailyReportUseCase implements IGetDailyReportUseCase {
  constructor(
    private readonly readingRepository: IReadingRepository,
    private readonly getTodayDate: () => string,
  ) {}

  async execute(
    userId: string,
    selectedDate?: string,
  ): Promise<DailyReportDTO> {
    const date = selectedDate
      ? ReadingDate.create(selectedDate).value
      : this.getTodayDate();

    const readings = await this.readingRepository.findByUserAndDateRange(
      userId,
      date,
      date,
    );

    const stats = calculateReportStatistics(readings);

    return {
      date,
      startDate: date,
      endDate: date,
      ...stats,
      readings: readings.map((reading) => reading.toJSON()),
    };
  }
}
