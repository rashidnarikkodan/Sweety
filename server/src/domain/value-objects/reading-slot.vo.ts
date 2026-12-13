export const READING_SLOTS = [
  "morning_fasting",
  "after_breakfast",
  "after_lunch",
  "after_dinner",
] as const;

export type ReadingSlot = (typeof READING_SLOTS)[number];

export const READING_SLOT_LABELS: Record<ReadingSlot, string> = {
  morning_fasting: "Morning (fasting)",
  after_breakfast: "After breakfast",
  after_lunch: "After lunch",
  after_dinner: "After dinner",
};

export function isValidReadingSlot(value: string): value is ReadingSlot {
  return (READING_SLOTS as readonly string[]).includes(value);
}
