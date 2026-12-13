import { randomUUID } from "node:crypto";
import { GlucoseReading } from "../../src/domain/entities/glucose-reading.entity";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../../src/domain/errors";
import type {
  CreateReadingInput,
  IReadingRepository,
  ListReadingsFilter,
  UpdateReadingInput,
} from "../../src/domain/interfaces/reading-repository.interface";
import {
  READING_SLOT_LABELS,
  READING_SLOTS,
} from "../../src/domain/value-objects/reading-slot.vo";

const SLOT_ORDER = new Map(READING_SLOTS.map((slot, idx) => [slot, idx]));

/**
 * In-memory implementation of IReadingRepository for isolated unit and integration tests.
 */
export class InMemoryReadingRepository implements IReadingRepository {
  private readonly readings = new Map<string, GlucoseReading>();

  async findById(id: string): Promise<GlucoseReading | null> {
    return this.readings.get(id) ?? null;
  }

  async findByUserId(
    userId: string,
    filter: ListReadingsFilter = {},
  ): Promise<GlucoseReading[]> {
    const items = Array.from(this.readings.values()).filter(
      (item) =>
        item.userId === userId &&
        (!filter.date || item.readingDate === filter.date),
    );

    return items.sort((a, b) => {
      if (a.readingDate !== b.readingDate) {
        return b.readingDate.localeCompare(a.readingDate);
      }
      return (SLOT_ORDER.get(a.slot) ?? 0) - (SLOT_ORDER.get(b.slot) ?? 0);
    });
  }

  async findByUserAndDateRange(
    userId: string,
    startDate: string,
    endDate: string,
  ): Promise<GlucoseReading[]> {
    const items = Array.from(this.readings.values()).filter(
      (item) =>
        item.userId === userId &&
        item.readingDate >= startDate &&
        item.readingDate <= endDate,
    );

    return items.sort((a, b) => {
      if (a.readingDate !== b.readingDate) {
        return a.readingDate.localeCompare(b.readingDate);
      }
      return (SLOT_ORDER.get(a.slot) ?? 0) - (SLOT_ORDER.get(b.slot) ?? 0);
    });
  }

  async createWithDailyLimitCheck(
    data: CreateReadingInput,
    maxPerDay: number,
  ): Promise<GlucoseReading> {
    const sameDayReadings = Array.from(this.readings.values()).filter(
      (item) =>
        item.userId === data.userId && item.readingDate === data.readingDate,
    );

    if (sameDayReadings.some((item) => item.slot === data.slot)) {
      throw new ConflictError(
        `You already have a ${READING_SLOT_LABELS[data.slot]} reading for this date.`,
      );
    }

    if (sameDayReadings.length >= maxPerDay) {
      throw new BadRequestError(
        `You can add only ${maxPerDay} readings per day.`,
      );
    }

    const now = new Date();
    const reading = new GlucoseReading({
      id: randomUUID(),
      userId: data.userId,
      readingDate: data.readingDate,
      slot: data.slot,
      value: data.value,
      createdAt: now,
      updatedAt: now,
    });

    this.readings.set(reading.id, reading);
    return reading;
  }

  async updateWithDailyLimitCheck(
    id: string,
    userId: string,
    data: UpdateReadingInput,
    maxPerDay: number,
  ): Promise<GlucoseReading> {
    const existing = this.readings.get(id);
    if (!existing || existing.userId !== userId) {
      throw new NotFoundError("Reading not found.");
    }

    const sameDayOtherReadings = Array.from(this.readings.values()).filter(
      (item) =>
        item.userId === userId &&
        item.readingDate === data.readingDate &&
        item.id !== id,
    );

    if (sameDayOtherReadings.some((item) => item.slot === data.slot)) {
      throw new ConflictError(
        `You already have a ${READING_SLOT_LABELS[data.slot]} reading for this date.`,
      );
    }

    if (sameDayOtherReadings.length >= maxPerDay) {
      throw new BadRequestError(
        `You can add only ${maxPerDay} readings per day.`,
      );
    }

    existing.update({
      readingDate: data.readingDate,
      slot: data.slot,
      value: data.value,
    });
    return existing;
  }

  async delete(id: string): Promise<void> {
    this.readings.delete(id);
  }
}
