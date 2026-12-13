import type { IReadingRepository } from "../../../domain/interfaces/reading-repository.interface";
import { ReadingDate } from "../../../domain/value-objects/reading-date.vo";
import type { ReportSummaryDTO } from "../../dtos/report.dto";
import type { IGetMonthToDateReportUseCase } from "../../interfaces/report-use-cases.interface";
import { calculateReportStatistics } from "./calculate-report-summary";

/**
 * Generates the month-to-date glucose report from day 1 through the selected date.
 */
export class GetMonthToDateReportUseCase implements IGetMonthToDateReportUseCase {
  constructor(
    private readonly readingRepository: IReadingRepository,
    private readonly getTodayDate: () => string,
  ) {}

  async execute(
    userId: string,
    selectedDate?: string,
  ): Promise<ReportSummaryDTO> {
    const date = selectedDate
      ? ReadingDate.create(selectedDate).value
      : this.getTodayDate();
    const startDate = ReadingDate.getMonthStart(date);

    const readings = await this.readingRepository.findByUserAndDateRange(
      userId,
      startDate,
      date,
    );

    const stats = calculateReportStatistics(readings);

    return {
      date,
      startDate,
      endDate: date,
      ...stats,
    };
  }
}
