import { z } from "zod";
import {
  MAX_GLUCOSE_VALUE,
  MIN_GLUCOSE_VALUE,
} from "../../domain/entities/glucose-reading.entity";
import { READING_SLOTS } from "../../domain/value-objects/reading-slot.vo";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const glucoseValueSchema = z
  .unknown()
  .superRefine((val, ctx) => {
    if (val === undefined || val === null || val === "") {
      ctx.addIssue({
        code: "custom",
        message: "Please enter a glucose value.",
      });
      return;
    }

    if (typeof val !== "number" || !Number.isInteger(val)) {
      ctx.addIssue({
        code: "custom",
        message: "Glucose value must be a whole number.",
      });
      return;
    }

    if (val < MIN_GLUCOSE_VALUE || val > MAX_GLUCOSE_VALUE) {
      ctx.addIssue({
        code: "custom",
        message: `Value must be between ${MIN_GLUCOSE_VALUE} and ${MAX_GLUCOSE_VALUE} mg/dl.`,
      });
    }
  })
  .transform((val) => val as number);

export const createReadingSchema = z.object({
  readingDate: z
    .string({ error: "Reading date is required." })
    .trim()
    .regex(DATE_REGEX, "Date must be in YYYY-MM-DD format."),
  slot: z.enum(READING_SLOTS, {
    error: "Invalid reading time slot.",
  }),
  value: glucoseValueSchema,
});

export const updateReadingSchema = z
  .object({
    readingDate: z
      .string()
      .trim()
      .regex(DATE_REGEX, "Date must be in YYYY-MM-DD format.")
      .optional(),
    slot: z
      .enum(READING_SLOTS, {
        error: "Invalid reading time slot.",
      })
      .optional(),
    value: glucoseValueSchema.optional(),
  })
  .refine(
    (data) =>
      data.readingDate !== undefined ||
      data.slot !== undefined ||
      data.value !== undefined,
    { message: "Provide at least one field to update." },
  );

export type CreateReadingBody = z.infer<typeof createReadingSchema>;
export type UpdateReadingBody = z.infer<typeof updateReadingSchema>;
