import { z } from "zod";
import { getTodayDateString } from "../../../shared/utils/date.utils";
import { READING_SLOTS } from "../types/reading.types";

export const readingFormSchema = z.object({
  readingDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format.")
    .refine((date) => date <= getTodayDateString(), {
      message: "Date cannot be in the future.",
    }),
  slot: z.enum(READING_SLOTS, {
    error: "Please select a reading time slot.",
  }),
  value: z
    .string()
    .trim()
    .superRefine((raw, ctx) => {
      if (!raw) {
        ctx.addIssue({
          code: "custom",
          message: "Please enter a glucose value.",
        });
        return;
      }

      const parsed = Number(raw);
      if (!Number.isInteger(parsed)) {
        ctx.addIssue({
          code: "custom",
          message: "Glucose value must be a whole number.",
        });
        return;
      }

      if (parsed < 40 || parsed > 600) {
        ctx.addIssue({
          code: "custom",
          message: "Value must be between 40 and 600 mg/dl.",
        });
      }
    }),
});

export type ReadingFormValues = z.infer<typeof readingFormSchema>;

export interface GlucoseRangeBadge {
  label: string;
  className: string;
}

export function getGlucoseStatus(value: number): GlucoseRangeBadge {
  if (value < 70) {
    return {
      label: "Low",
      className: "bg-warning-bg text-warning border border-amber-200",
    };
  }
  if (value <= 140) {
    return {
      label: "In range",
      className: "bg-success-bg text-success border border-emerald-200",
    };
  }
  if (value <= 180) {
    return {
      label: "Elevated",
      className: "bg-warning-bg text-warning border border-amber-200",
    };
  }
  return {
    label: "High",
    className: "bg-danger-bg text-danger border border-danger-border",
  };
}
