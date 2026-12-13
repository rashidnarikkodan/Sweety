import { Activity, Pencil, Plus, Trash2 } from "lucide-react";
import {
  READING_SLOT_LABELS,
  READING_SLOTS,
  type GlucoseReading,
  type ReadingSlot,
} from "../types/reading.types";
import { getGlucoseStatus } from "../utils/reading.schemas";

interface DailySlotGridProps {
  readings: GlucoseReading[];
  deletingId: string | null;
  onAddSlot: (slot: ReadingSlot) => void;
  onEditReading: (reading: GlucoseReading) => void;
  onDeleteReading: (reading: GlucoseReading) => void;
}

export function DailySlotGrid({
  readings,
  deletingId,
  onAddSlot,
  onEditReading,
  onDeleteReading,
}: DailySlotGridProps) {
  const bySlot = new Map<ReadingSlot, GlucoseReading>(
    readings.map((item) => [item.slot, item]),
  );

  return (
    <section
      aria-label="Daily reading slots"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {READING_SLOTS.map((slot) => {
        const reading = bySlot.get(slot);
        const status = reading ? getGlucoseStatus(reading.value) : null;
        const isDeleting = reading ? deletingId === reading.id : false;

        return (
          <div
            key={slot}
            className={`flex flex-col justify-between rounded-2xl border p-5 transition-colors ${
              reading
                ? "border-border bg-surface-elevated shadow-soft"
                : "border-dashed border-border-strong bg-surface-elevated/60"
            }`}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink">
                  {READING_SLOT_LABELS[slot]}
                </span>
                <Activity
                  className={`h-4 w-4 ${
                    reading ? "text-brand-600" : "text-ink-soft"
                  }`}
                  aria-hidden="true"
                />
              </div>

              {reading && status ? (
                <div className="mt-4 flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-bold tabular-nums text-ink">
                      {reading.value}
                    </span>
                    <span className="text-xs font-medium text-ink-muted">
                      mg/dL
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.className}`}
                  >
                    {status.label}
                  </span>
                </div>
              ) : (
                <div className="mt-4">
                  <p className="text-2xl font-bold tabular-nums text-ink-soft">
                    — mg/dL
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    No reading logged
                  </p>
                </div>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2 border-t border-border pt-3">
              {reading ? (
                <>
                  <button
                    type="button"
                    onClick={() => onEditReading(reading)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-muted hover:bg-surface-subtle hover:text-ink"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => onDeleteReading(reading)}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-danger hover:bg-danger-bg disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isDeleting ? "Deleting..." : "Delete"}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onAddSlot(slot)}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add reading</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </section>
  );
}
