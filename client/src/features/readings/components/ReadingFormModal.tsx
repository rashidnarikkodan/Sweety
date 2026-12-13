import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { extractApiErrorMessage } from "../../../shared/api/api-error";
import { Button } from "../../../shared/components/Button";
import { getTodayDateString } from "../../../shared/utils/date.utils";
import {
  READING_SLOT_LABELS,
  READING_SLOTS,
  type CreateReadingPayload,
  type GlucoseReading,
  type ReadingSlot,
  type UpdateReadingPayload,
} from "../types/reading.types";
import {
  readingFormSchema,
  type ReadingFormValues,
} from "../utils/reading.schemas";

interface ReadingFormModalProps {
  isOpen: boolean;
  initialDate: string;
  initialSlot?: ReadingSlot;
  editingReading?: GlucoseReading | null;
  onClose: () => void;
  onCreate: (payload: CreateReadingPayload) => Promise<void>;
  onUpdate: (id: string, payload: UpdateReadingPayload) => Promise<void>;
}

export function ReadingFormModal({
  isOpen,
  initialDate,
  initialSlot = "morning_fasting",
  editingReading = null,
  onClose,
  onCreate,
  onUpdate,
}: ReadingFormModalProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const isEditing = editingReading !== null;
  const today = getTodayDateString();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReadingFormValues>({
    resolver: zodResolver(readingFormSchema),
    defaultValues: {
      readingDate: editingReading?.readingDate ?? initialDate,
      slot: editingReading?.slot ?? initialSlot,
      value: editingReading ? String(editingReading.value) : "",
    },
  });

  useEffect(() => {
    if (!isOpen) return;
    reset({
      readingDate: editingReading?.readingDate ?? initialDate,
      slot: editingReading?.slot ?? initialSlot,
      value: editingReading ? String(editingReading.value) : "",
    });
  }, [isOpen, editingReading, initialDate, initialSlot, reset]);

  if (!isOpen) {
    return null;
  }

  const onSubmit = async (values: ReadingFormValues) => {
    setServerError(null);
    const numericValue = Number(values.value);

    try {
      if (isEditing && editingReading) {
        await onUpdate(editingReading.id, {
          readingDate: values.readingDate,
          slot: values.slot,
          value: numericValue,
        });
      } else {
        await onCreate({
          readingDate: values.readingDate,
          slot: values.slot,
          value: numericValue,
        });
      }
      onClose();
    } catch (error) {
      setServerError(
        extractApiErrorMessage(error, "Could not save reading. Please retry."),
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reading-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-3xl border border-border bg-surface-elevated p-6 shadow-card">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <h2 id="reading-modal-title" className="text-lg font-bold text-ink">
            {isEditing ? "Edit glucose reading" : "Log glucose reading"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-xl p-1.5 text-ink-soft hover:bg-surface-subtle hover:text-ink"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="mt-5 space-y-4"
        >
          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-bg px-3.5 py-3 text-sm text-danger"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{serverError}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="reading-date"
              className="block text-sm font-medium text-ink"
            >
              Date
            </label>
            <input
              id="reading-date"
              type="date"
              max={today}
              className={`w-full rounded-xl border bg-surface-elevated px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 ${
                errors.readingDate
                  ? "border-danger focus:border-danger focus:ring-danger/20"
                  : "border-border focus:border-brand-500 focus:ring-brand-500/20"
              }`}
              {...register("readingDate")}
            />
            {errors.readingDate?.message && (
              <p className="text-xs font-medium text-danger">
                {errors.readingDate.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reading-slot"
              className="block text-sm font-medium text-ink"
            >
              Time slot
            </label>
            <select
              id="reading-slot"
              className={`w-full rounded-xl border bg-surface-elevated px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 ${
                errors.slot
                  ? "border-danger focus:border-danger focus:ring-danger/20"
                  : "border-border focus:border-brand-500 focus:ring-brand-500/20"
              }`}
              {...register("slot")}
            >
              {READING_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {READING_SLOT_LABELS[slot]}
                </option>
              ))}
            </select>
            {errors.slot?.message && (
              <p className="text-xs font-medium text-danger">
                {errors.slot.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="reading-value"
              className="block text-sm font-medium text-ink"
            >
              Glucose value (mg/dL)
            </label>
            <input
              id="reading-value"
              type="number"
              inputMode="numeric"
              step="1"
              min={40}
              max={600}
              placeholder="e.g. 115"
              className={`w-full rounded-xl border bg-surface-elevated px-3.5 py-2.5 text-sm tabular-nums text-ink focus:outline-none focus:ring-2 ${
                errors.value
                  ? "border-danger focus:border-danger focus:ring-danger/20"
                  : "border-border focus:border-brand-500 focus:ring-brand-500/20"
              }`}
              {...register("value")}
            />
            {errors.value?.message ? (
              <p className="text-xs font-medium text-danger">
                {errors.value.message}
              </p>
            ) : (
              <p className="text-xs text-ink-soft">
                Whole number between 40 and 600 mg/dL.
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {isSubmitting
                ? "Saving..."
                : isEditing
                  ? "Save changes"
                  : "Save reading"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
