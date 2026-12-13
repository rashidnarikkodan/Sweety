import {
  GlucoseReading,
  MAX_READINGS_PER_DAY,
} from "../../../domain/entities/glucose-reading.entity";
import { BadRequestError } from "../../../domain/errors";
import type { IReadingRepository } from "../../../domain/interfaces/reading-repository.interface";
import { ReadingDate } from "../../../domain/value-objects/reading-date.vo";
import { isValidReadingSlot } from "../../../domain/value-objects/reading-slot.vo";
import type {
  CreateReadingDTO,
  ReadingResponseDTO,
} from "../../dtos/reading.dto";
import type { ICreateReadingUseCase } from "../../interfaces/reading-use-cases.interface";

/**
 * Validates and persists a new glucose reading for the authenticated user.
 */
export class CreateReadingUseCase implements ICreateReadingUseCase {
  constructor(
    private readonly readingRepository: IReadingRepository,
    private readonly getTodayDate: () => string,
    private readonly maxReadingsPerDay: number = MAX_READINGS_PER_DAY,
  ) {}

  async execute(dto: CreateReadingDTO): Promise<ReadingResponseDTO> {
    if (!isValidReadingSlot(dto.slot)) {
      throw new BadRequestError("Invalid reading time slot.");
    }

    const validatedValue = GlucoseReading.validateValue(dto.value);
    const validatedDate = ReadingDate.ensureNotFuture(
      dto.readingDate,
      this.getTodayDate(),
    );

    const created = await this.readingRepository.createWithDailyLimitCheck(
      {
        userId: dto.userId,
        readingDate: validatedDate.value,
        slot: dto.slot,
        value: validatedValue,
      },
      this.maxReadingsPerDay,
    );

    return created.toJSON();
  }
}
