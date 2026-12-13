import {
  GlucoseReading,
  MAX_READINGS_PER_DAY,
} from "../../../domain/entities/glucose-reading.entity";
import { BadRequestError } from "../../../domain/errors";
import type { IReadingRepository } from "../../../domain/interfaces/reading-repository.interface";
import { ReadingDate } from "../../../domain/value-objects/reading-date.vo";
import { isValidReadingSlot } from "../../../domain/value-objects/reading-slot.vo";
import type {
  ReadingResponseDTO,
  UpdateReadingDTO,
} from "../../dtos/reading.dto";
import type { IUpdateReadingUseCase } from "../../interfaces/reading-use-cases.interface";
import { findOwnedReading } from "./find-owned-reading";

/**
 * Updates an owned glucose reading while enforcing all creation rules.
 */
export class UpdateReadingUseCase implements IUpdateReadingUseCase {
  constructor(
    private readonly readingRepository: IReadingRepository,
    private readonly getTodayDate: () => string,
    private readonly maxReadingsPerDay: number = MAX_READINGS_PER_DAY,
  ) {}

  async execute(dto: UpdateReadingDTO): Promise<ReadingResponseDTO> {
    const existing = await findOwnedReading(
      this.readingRepository,
      dto.readingId,
      dto.userId,
    );

    const nextSlot = dto.slot ?? existing.slot;
    if (!isValidReadingSlot(nextSlot)) {
      throw new BadRequestError("Invalid reading time slot.");
    }

    const nextDate =
      dto.readingDate !== undefined
        ? ReadingDate.ensureNotFuture(dto.readingDate, this.getTodayDate())
            .value
        : existing.readingDate;

    const nextValue =
      dto.value !== undefined
        ? GlucoseReading.validateValue(dto.value)
        : existing.value;

    const updated = await this.readingRepository.updateWithDailyLimitCheck(
      existing.id,
      dto.userId,
      {
        readingDate: nextDate,
        slot: nextSlot,
        value: nextValue,
      },
      this.maxReadingsPerDay,
    );

    return updated.toJSON();
  }
}
