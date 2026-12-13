import type { DailyReportDTO, ReportSummaryDTO } from "../dtos/report.dto";

export interface IGetDailyReportUseCase {
  execute(userId: string, selectedDate?: string): Promise<DailyReportDTO>;
}

export interface IGetMonthToDateReportUseCase {
  execute(userId: string, selectedDate?: string): Promise<ReportSummaryDTO>;
}

export interface IGetPreviousMonthReportUseCase {
  execute(userId: string, selectedDate?: string): Promise<ReportSummaryDTO>;
}
