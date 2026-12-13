import { BadRequestError } from "../errors";
import type { ReadingSlot } from "../value-objects/reading-slot.vo";

export const MIN_GLUCOSE_VALUE = 40;
export const MAX_GLUCOSE_VALUE = 600;
export const MAX_READINGS_PER_DAY = 4;

export interface GlucoseReadingProps {
  id: string;
  userId: string;
  readingDate: string;
  slot: ReadingSlot;
  value: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Domain entity representing a single blood glucose reading.
 */
export class GlucoseReading {
  constructor(private readonly props: GlucoseReadingProps) {
    GlucoseReading.validateValue(props.value);
  }

  static validateValue(value: unknown): number {
    if (value === undefined || value === null || value === "") {
      throw new BadRequestError("Please enter a glucose value.");
    }

    if (typeof value !== "number" || !Number.isInteger(value)) {
      throw new BadRequestError("Glucose value must be a whole number.");
    }

    if (value < MIN_GLUCOSE_VALUE || value > MAX_GLUCOSE_VALUE) {
      throw new BadRequestError(
        `Value must be between ${MIN_GLUCOSE_VALUE} and ${MAX_GLUCOSE_VALUE} mg/dl.`,
      );
    }

    return value;
  }

  get id(): string {
    return this.props.id;
  }

  get userId(): string {
    return this.props.userId;
  }

  get readingDate(): string {
    return this.props.readingDate;
  }

  get slot(): ReadingSlot {
    return this.props.slot;
  }

  get value(): number {
    return this.props.value;
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  get updatedAt(): Date {
    return this.props.updatedAt;
  }

  isOwnedBy(userId: string): boolean {
    return this.props.userId === userId;
  }

  update(changes: {
    readingDate?: string;
    slot?: ReadingSlot;
    value?: number;
  }): void {
    if (changes.value !== undefined) {
      this.props.value = GlucoseReading.validateValue(changes.value);
    }
    if (changes.readingDate !== undefined) {
      this.props.readingDate = changes.readingDate;
    }
    if (changes.slot !== undefined) {
      this.props.slot = changes.slot;
    }
    this.props.updatedAt = new Date();
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      readingDate: this.readingDate,
      slot: this.slot,
      value: this.value,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
