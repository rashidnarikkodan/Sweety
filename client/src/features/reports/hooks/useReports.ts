import { useCallback, useEffect, useState } from "react";
import { extractApiErrorMessage } from "../../../shared/api/api-error";
import {
  fetchDailyReport,
  fetchMonthToDateReport,
  fetchPreviousMonthReport,
} from "../api/reports.api";
import type { DailyReport, ReportSummary } from "../types/report.types";

export function useReports(selectedDate: string) {
  const [dailyReport, setDailyReport] = useState<DailyReport | null>(null);
  const [monthToDateReport, setMonthToDateReport] =
    useState<ReportSummary | null>(null);
  const [previousMonthReport, setPreviousMonthReport] =
    useState<ReportSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [daily, mtd, prev] = await Promise.all([
        fetchDailyReport(selectedDate),
        fetchMonthToDateReport(selectedDate),
        fetchPreviousMonthReport(selectedDate),
      ]);
      setDailyReport(daily);
      setMonthToDateReport(mtd);
      setPreviousMonthReport(prev);
    } catch (err) {
      setError(extractApiErrorMessage(err, "Failed to load glucose reports."));
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    let isMounted = true;

    const run = async () => {
      try {
        const [daily, mtd, prev] = await Promise.all([
          fetchDailyReport(selectedDate),
          fetchMonthToDateReport(selectedDate),
          fetchPreviousMonthReport(selectedDate),
        ]);
        if (isMounted) {
          setDailyReport(daily);
          setMonthToDateReport(mtd);
          setPreviousMonthReport(prev);
          setError(null);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            extractApiErrorMessage(err, "Failed to load glucose reports."),
          );
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void run();

    return () => {
      isMounted = false;
    };
  }, [selectedDate]);

  return {
    dailyReport,
    monthToDateReport,
    previousMonthReport,
    isLoading,
    error,
    reload: loadReports,
  };
}
