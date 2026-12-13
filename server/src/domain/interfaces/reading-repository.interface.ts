import type { GlucoseReading } from "../entities/glucose-reading.entity";
import type { ReadingSlot } from "../value-objects/reading-slot.vo";

export interface CreateReadingInput {
  userId: string;
  readingDate: string;
  slot: ReadingSlot;
  value: number;
}

export interface UpdateReadingInput {
  readingDate: string;
  slot: ReadingSlot;
  value: number;
}

export interface ListReadingsFilter {
  date?: string;
}

/**
 * Repository contract for glucose reading persistence and concurrency-safe rules.
 */
export interface IReadingRepository {
  findById(id: string): Promise<GlucoseReading | null>;
  findByUserId(
    userId: string,
    filter?: ListReadingsFilter,
  ): Promise<GlucoseReading[]>;
  findByUserAndDateRange(
    userId: string,
    startDate: string,
    endDate: string,
  ): Promise<GlucoseReading[]>;
  createWithDailyLimitCheck(
    data: CreateReadingInput,
    maxPerDay: number,
  ): Promise<GlucoseReading>;
  updateWithDailyLimitCheck(
    id: string,
    userId: string,
    data: UpdateReadingInput,
    maxPerDay: number,
  ): Promise<GlucoseReading>;
  delete(id: string): Promise<void>;
}
