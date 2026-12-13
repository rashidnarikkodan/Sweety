import type { IReadingRepository } from "../../../domain/interfaces/reading-repository.interface";
import { ReadingDate } from "../../../domain/value-objects/reading-date.vo";
import type { ReportSummaryDTO } from "../../dtos/report.dto";
import type { IGetPreviousMonthReportUseCase } from "../../interfaces/report-use-cases.interface";
import { calculateReportStatistics } from "./calculate-report-summary";

/**
 * Generates the summary report for the entire previous calendar month.
 */
export class GetPreviousMonthReportUseCase implements IGetPreviousMonthReportUseCase {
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
    const { startDate, endDate } = ReadingDate.getPreviousMonthRange(date);

    const readings = await this.readingRepository.findByUserAndDateRange(
      userId,
      startDate,
      endDate,
    );

    const stats = calculateReportStatistics(readings);

    return {
      date,
      startDate,
      endDate,
      ...stats,
    };
  }
}
