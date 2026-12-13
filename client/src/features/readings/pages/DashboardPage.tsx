import { useState } from "react";
import { AlertCircle, Calendar, Plus } from "lucide-react";
import { extractApiErrorMessage } from "../../../shared/api/api-error";
import { AppHeader } from "../../../shared/components/AppHeader";
import { Button } from "../../../shared/components/Button";
import {
  formatDisplayDate,
  getTodayDateString,
} from "../../../shared/utils/date.utils";
import { useAuth } from "../../auth/hooks/useAuth";
import { DailySlotGrid } from "../components/DailySlotGrid";
import { ReadingFormModal } from "../components/ReadingFormModal";
import { ReadingHistoryTable } from "../components/ReadingHistoryTable";
import { useReadings } from "../hooks/useReadings";
import type { GlucoseReading, ReadingSlot } from "../types/reading.types";

export function DashboardPage() {
  const { user } = useAuth();
  const today = getTodayDateString();
  const [selectedDate, setSelectedDate] = useState(today);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalSlot, setModalSlot] = useState<ReadingSlot>("morning_fasting");
  const [editingReading, setEditingReading] = useState<GlucoseReading | null>(
    null,
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const {
    dailyReadings,
    historyReadings,
    isLoading,
    error,
    addReading,
    editReading,
    removeReading,
  } = useReadings(selectedDate);

  const openCreateModal = (slot: ReadingSlot = "morning_fasting") => {
    setActionError(null);
    setEditingReading(null);
    setModalSlot(slot);
    setModalOpen(true);
  };

  const openEditModal = (reading: GlucoseReading) => {
    setActionError(null);
    setEditingReading(reading);
    setModalSlot(reading.slot);
    setModalOpen(true);
  };

  const handleDelete = async (reading: GlucoseReading) => {
    setActionError(null);
    setDeletingId(reading.id);
    try {
      await removeReading(reading.id);
    } catch (err) {
      setActionError(
        extractApiErrorMessage(err, "Failed to delete reading. Please retry."),
      );
    } finally {
      setDeletingId(null);
    }
  };

  const dailyAverage =
    dailyReadings.length > 0
      ? (
          Math.round(
            (dailyReadings.reduce((sum, r) => sum + r.value, 0) /
              dailyReadings.length) *
              10,
          ) / 10
        ).toFixed(1)
      : "—";

  return (
    <div className="min-h-screen bg-surface">
      <AppHeader />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <section className="rounded-3xl border border-border bg-surface-elevated p-6 shadow-card sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-ink">
                Welcome back, {user?.name}
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Showing readings for{" "}
                <span className="font-semibold text-ink">
                  {formatDisplayDate(selectedDate)}
                </span>{" "}
                · {dailyReadings.length}/4 slots logged · Daily avg:{" "}
                <span className="font-semibold tabular-nums text-ink">
                  {dailyAverage} {dailyAverage === "—" ? "" : "mg/dL"}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm text-ink">
                <Calendar
                  className="h-4 w-4 text-brand-600"
                  aria-hidden="true"
                />
                <input
                  type="date"
                  aria-label="Selected date"
                  max={today}
                  value={selectedDate}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  className="bg-transparent font-medium focus:outline-none"
                />
              </label>

              <Button
                disabled={dailyReadings.length >= 4}
                onClick={() => openCreateModal()}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Log reading</span>
              </Button>
            </div>
          </div>
        </section>

        {(error || actionError) && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-danger-border bg-danger-bg px-4 py-3 text-sm text-danger"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />
            <span>{actionError ?? error}</span>
          </div>
        )}

        {isLoading ? (
          <div className="rounded-3xl border border-border bg-surface-elevated p-10 text-center text-sm text-ink-muted">
            Loading your glucose readings...
          </div>
        ) : (
          <>
            <DailySlotGrid
              readings={dailyReadings}
              deletingId={deletingId}
              onAddSlot={openCreateModal}
              onEditReading={openEditModal}
              onDeleteReading={handleDelete}
            />

            <ReadingHistoryTable
              readings={historyReadings}
              deletingId={deletingId}
              onEdit={openEditModal}
              onDelete={handleDelete}
            />
          </>
        )}
      </main>

      <ReadingFormModal
        isOpen={modalOpen}
        initialDate={selectedDate}
        initialSlot={modalSlot}
        editingReading={editingReading}
        onClose={() => setModalOpen(false)}
        onCreate={addReading}
        onUpdate={editReading}
      />
    </div>
  );
}
