import { httpClient } from "../../../shared/api/http-client";
import type { ApiResponse } from "../../../shared/types/api.types";
import type { DailyReport, ReportSummary } from "../types/report.types";

export async function fetchDailyReport(date: string): Promise<DailyReport> {
  const response = await httpClient.get<ApiResponse<{ report: DailyReport }>>(
    "/reports/daily",
    { params: { date } },
  );
  return response.data.data.report;
}

export async function fetchMonthToDateReport(
  date: string,
): Promise<ReportSummary> {
  const response = await httpClient.get<ApiResponse<{ report: ReportSummary }>>(
    "/reports/month-to-date",
    { params: { date } },
  );
  return response.data.data.report;
}

export async function fetchPreviousMonthReport(
  date: string,
): Promise<ReportSummary> {
  const response = await httpClient.get<ApiResponse<{ report: ReportSummary }>>(
    "/reports/previous-month",
    { params: { date } },
  );
  return response.data.data.report;
}
