import type { IReadingRepository } from "../../../domain/interfaces/reading-repository.interface";
import type { IDeleteReadingUseCase } from "../../interfaces/reading-use-cases.interface";
import { findOwnedReading } from "./find-owned-reading";

/**
 * Deletes an owned glucose reading, freeing its date-and-slot combination.
 */
export class DeleteReadingUseCase implements IDeleteReadingUseCase {
  constructor(private readonly readingRepository: IReadingRepository) {}

  async execute(readingId: string, userId: string): Promise<void> {
    const reading = await findOwnedReading(
      this.readingRepository,
      readingId,
      userId,
    );
    await this.readingRepository.delete(reading.id);
  }
}
