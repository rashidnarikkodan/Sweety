import type { GlucoseReading } from "../../readings/types/reading.types";

export type ReportPeriod = "daily" | "month-to-date" | "previous-month";

export interface ReportSummary {
  date: string;
  startDate: string;
  endDate: string;
  highest: number | null;
  lowest: number | null;
  average: number | null;
  count: number;
}

export interface DailyReport extends ReportSummary {
  readings: GlucoseReading[];
}
