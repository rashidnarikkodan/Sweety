import type { IReadingRepository } from "../../../domain/interfaces/reading-repository.interface";
import { ReadingDate } from "../../../domain/value-objects/reading-date.vo";
import type {
  ListReadingsDTO,
  ReadingResponseDTO,
} from "../../dtos/reading.dto";
import type { IListReadingsUseCase } from "../../interfaces/reading-use-cases.interface";

/**
 * Lists readings belonging to the authenticated user, optionally filtered by date.
 */
export class ListReadingsUseCase implements IListReadingsUseCase {
  constructor(private readonly readingRepository: IReadingRepository) {}

  async execute(dto: ListReadingsDTO): Promise<ReadingResponseDTO[]> {
    const validatedDate = dto.date
      ? ReadingDate.create(dto.date).value
      : undefined;

    const readings = await this.readingRepository.findByUserId(dto.userId, {
      date: validatedDate,
    });

    return readings.map((reading) => reading.toJSON());
  }
}
