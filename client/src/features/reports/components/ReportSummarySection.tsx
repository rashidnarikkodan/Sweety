import {
  Activity,
  ArrowDown,
  ArrowUp,
  CalendarRange,
  Hash,
} from "lucide-react";
import { StatCard } from "../../../shared/components/StatCard";
import { formatDisplayDate } from "../../../shared/utils/date.utils";
import type { ReportSummary } from "../types/report.types";

interface ReportSummarySectionProps {
  title: string;
  description: string;
  report: ReportSummary;
}

export function ReportSummarySection({
  title,
  description,
  report,
}: ReportSummarySectionProps) {
  const formatMetric = (val: number | null, decimals = 0) => {
    if (val === null) return "—";
    return decimals > 0 ? val.toFixed(decimals) : String(val);
  };

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-ink">{title}</h2>
          <p className="text-sm text-ink-muted">{description}</p>
        </div>

        <span className="inline-flex w-fit items-center gap-2 rounded-xl bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 ring-1 ring-brand-200">
          <CalendarRange className="h-4 w-4" aria-hidden="true" />
          <span>
            {report.startDate === report.endDate
              ? formatDisplayDate(report.startDate)
              : `${formatDisplayDate(report.startDate)} – ${formatDisplayDate(report.endDate)}`}
          </span>
        </span>
      </div>

      {report.count === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-surface-elevated p-10 text-center">
          <p className="text-base font-semibold text-ink">
            No readings recorded for this period
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Choose another date or log glucose readings on the Readings page to
            see statistics here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Highest"
            value={formatMetric(report.highest)}
            unit="mg/dL"
            icon={<ArrowUp className="h-4 w-4" aria-hidden="true" />}
          />
          <StatCard
            label="Lowest"
            value={formatMetric(report.lowest)}
            unit="mg/dL"
            icon={<ArrowDown className="h-4 w-4" aria-hidden="true" />}
          />
          <StatCard
            label="Average"
            value={formatMetric(report.average, 1)}
            unit="mg/dL"
            sublabel="Rounded to 1 decimal place"
            icon={<Activity className="h-4 w-4" aria-hidden="true" />}
          />
          <StatCard
            label="Readings"
            value={String(report.count)}
            sublabel={
              report.count === 1
                ? "1 reading recorded"
                : `${report.count} readings recorded`
            }
            icon={<Hash className="h-4 w-4" aria-hidden="true" />}
          />
        </div>
      )}
    </section>
  );
}
