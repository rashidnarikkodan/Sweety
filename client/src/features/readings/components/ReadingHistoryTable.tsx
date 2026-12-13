import { Pencil, Trash2 } from "lucide-react";
import { formatDisplayDate } from "../../../shared/utils/date.utils";
import {
  READING_SLOT_LABELS,
  type GlucoseReading,
} from "../types/reading.types";
import { getGlucoseStatus } from "../utils/reading.schemas";

interface ReadingHistoryTableProps {
  readings: GlucoseReading[];
  deletingId: string | null;
  onEdit: (reading: GlucoseReading) => void;
  onDelete: (reading: GlucoseReading) => void;
}

export function ReadingHistoryTable({
  readings,
  deletingId,
  onEdit,
  onDelete,
}: ReadingHistoryTableProps) {
  return (
    <section className="rounded-3xl border border-border bg-surface-elevated p-6 shadow-soft">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-ink">Reading history</h2>
          <p className="text-xs text-ink-muted">
            All recorded blood glucose entries ordered by most recent date.
          </p>
        </div>
        <span className="rounded-xl bg-surface-subtle px-3 py-1 text-xs font-semibold text-ink-muted">
          {readings.length} {readings.length === 1 ? "entry" : "entries"}
        </span>
      </div>

      {readings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border px-6 py-10 text-center">
          <p className="text-sm font-semibold text-ink">
            No glucose readings yet
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Log your first reading using one of the daily slots above.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border text-xs font-semibold uppercase tracking-wide text-ink-muted">
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Time slot</th>
                <th className="py-3 pr-4">Value</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {readings.map((reading) => {
                const status = getGlucoseStatus(reading.value);
                const isDeleting = deletingId === reading.id;

                return (
                  <tr key={reading.id} className="hover:bg-surface/60">
                    <td className="whitespace-nowrap py-3.5 pr-4 font-medium text-ink">
                      {formatDisplayDate(reading.readingDate)}
                    </td>
                    <td className="whitespace-nowrap py-3.5 pr-4 text-ink-muted">
                      {READING_SLOT_LABELS[reading.slot]}
                    </td>
                    <td className="whitespace-nowrap py-3.5 pr-4 font-bold tabular-nums text-ink">
                      {reading.value}{" "}
                      <span className="text-xs font-normal text-ink-muted">
                        mg/dL
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3.5 pr-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </td>
                    <td className="whitespace-nowrap py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(reading)}
                          aria-label={`Edit ${READING_SLOT_LABELS[reading.slot]} reading`}
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-subtle hover:text-ink"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => onDelete(reading)}
                          aria-label={`Delete ${READING_SLOT_LABELS[reading.slot]} reading`}
                          className="rounded-lg p-1.5 text-danger hover:bg-danger-bg disabled:opacity-50"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
