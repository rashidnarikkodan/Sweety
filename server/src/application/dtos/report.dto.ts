import type { ReadingResponseDTO } from "./reading.dto";

export interface ReportSummaryDTO {
  date: string;
  startDate: string;
  endDate: string;
  highest: number | null;
  lowest: number | null;
  average: number | null;
  count: number;
}

export interface DailyReportDTO extends ReportSummaryDTO {
  readings: ReadingResponseDTO[];
}
