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

export interface GlucoseReading {
  id: string;
  userId: string;
  readingDate: string;
  slot: ReadingSlot;
  value: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReadingPayload {
  readingDate: string;
  slot: ReadingSlot;
  value: number;
}

export interface UpdateReadingPayload {
  readingDate?: string;
  slot?: ReadingSlot;
  value?: number;
}
