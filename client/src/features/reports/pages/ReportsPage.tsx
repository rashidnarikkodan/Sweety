import { useState } from "react";
import { AlertCircle, Calendar } from "lucide-react";
import { AppHeader } from "../../../shared/components/AppHeader";
import { getTodayDateString } from "../../../shared/utils/date.utils";
import { READING_SLOT_LABELS } from "../../readings/types/reading.types";
import { getGlucoseStatus } from "../../readings/utils/reading.schemas";
import { DailyReadingsChart } from "../components/DailyReadingsChart";
import { ReportSummarySection } from "../components/ReportSummarySection";
import { useReports } from "../hooks/useReports";
import type { ReportPeriod } from "../types/report.types";

const REPORT_TABS: Array<{ id: ReportPeriod; label: string }> = [
  { id: "daily", label: "Daily" },
  { id: "month-to-date", label: "Month-to-date" },
  { id: "previous-month", label: "Previous month" },
];

export function ReportsPage() {
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [activeTab, setActiveTab] = useState<ReportPeriod>("daily");

  const {
    dailyReport,
    monthToDateReport,
    previousMonthReport,
    isLoading,
    error,
  } = useReports(selectedDate);

  return (
    <div className="min-h-screen bg-surface">
      <AppHeader />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <section className="rounded-3xl border border-border bg-surface-elevated p-6 shadow-card sm:p-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-ink">
                Glucose Reports
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Inspect daily readings, month-to-date progress, and previous
                calendar month summaries.
              </p>
            </div>

            <label className="inline-flex w-fit items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm text-ink">
              <Calendar className="h-4 w-4 text-brand-600" aria-hidden="true" />
              <input
                type="date"
                aria-label="Report reference date"
                max={today}
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                className="bg-transparent font-medium focus:outline-none"
              />
            </label>
          </div>

          <div
            role="tablist"
            aria-label="Report period"
            className="mt-6 grid grid-cols-3 rounded-2xl bg-surface-subtle p-1 sm:max-w-md"
          >
            {REPORT_TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-xl py-2 text-xs font-semibold transition-all sm:text-sm ${
                    isSelected
                      ? "bg-surface-elevated text-ink shadow-soft"
                      : "text-ink-muted hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{error}</span>
          </div>
        )}

        {isLoading ? (
          <div className="rounded-3xl border border-border bg-surface-elevated p-10 text-center text-sm text-ink-muted">
            Generating reports...
          </div>
        ) : (
          <>
            {activeTab === "daily" && dailyReport && (
              <div className="space-y-6">
                <ReportSummarySection
                  title="Daily Report"
                  description="Summary and readings recorded on the selected date."
                  report={dailyReport}
                />

                {dailyReport.readings.length > 0 && (
                  <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
                    <DailyReadingsChart readings={dailyReport.readings} />

                    <div className="rounded-3xl border border-border bg-surface-elevated p-6 shadow-soft">
                      <h3 className="text-base font-bold text-ink">
                        Readings for this date
                      </h3>
                      <div className="mt-4 space-y-3">
                        {dailyReport.readings.map((reading) => {
                          const status = getGlucoseStatus(reading.value);
                          return (
                            <div
                              key={reading.id}
                              className="flex items-center justify-between rounded-2xl border border-border bg-surface px-4 py-3"
                            >
                              <div>
                                <p className="text-sm font-semibold text-ink">
                                  {READING_SLOT_LABELS[reading.slot]}
                                </p>
                                <span
                                  className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${status.className}`}
                                >
                                  {status.label}
                                </span>
                              </div>
                              <p className="text-lg font-bold tabular-nums text-ink">
                                {reading.value}{" "}
                                <span className="text-xs font-normal text-ink-muted">
                                  mg/dL
                                </span>
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "month-to-date" && monthToDateReport && (
              <ReportSummarySection
                title="Month-to-Date Report"
                description="Inclusive summary from the 1st of the selected month through the selected date."
                report={monthToDateReport}
              />
            )}

            {activeTab === "previous-month" && previousMonthReport && (
              <ReportSummarySection
                title="Previous-Month Report"
                description="Inclusive summary covering the entire previous calendar month."
                report={previousMonthReport}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
