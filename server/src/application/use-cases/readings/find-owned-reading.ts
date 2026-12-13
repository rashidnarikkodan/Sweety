import type { GlucoseReading } from "../../../domain/entities/glucose-reading.entity";
import { ForbiddenError, NotFoundError } from "../../../domain/errors";
import type { IReadingRepository } from "../../../domain/interfaces/reading-repository.interface";

/**
 * Fetches a reading by ID and enforces ownership by the requesting user.
 */
export async function findOwnedReading(
  readingRepository: IReadingRepository,
  readingId: string,
  userId: string,
): Promise<GlucoseReading> {
  const reading = await readingRepository.findById(readingId);

  if (!reading) {
    throw new NotFoundError("Reading not found.");
  }

  if (!reading.isOwnedBy(userId)) {
    throw new ForbiddenError("You do not have access to this reading.");
  }

  return reading;
}
