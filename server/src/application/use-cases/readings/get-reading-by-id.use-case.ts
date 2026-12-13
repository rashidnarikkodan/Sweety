import type { IReadingRepository } from "../../../domain/interfaces/reading-repository.interface";
import type { ReadingResponseDTO } from "../../dtos/reading.dto";
import type { IGetReadingByIdUseCase } from "../../interfaces/reading-use-cases.interface";
import { findOwnedReading } from "./find-owned-reading";

/**
 * Retrieves a single reading owned by the authenticated user.
 */
export class GetReadingByIdUseCase implements IGetReadingByIdUseCase {
  constructor(private readonly readingRepository: IReadingRepository) {}

  async execute(
    readingId: string,
    userId: string,
  ): Promise<ReadingResponseDTO> {
    const reading = await findOwnedReading(
      this.readingRepository,
      readingId,
      userId,
    );
    return reading.toJSON();
  }
}
