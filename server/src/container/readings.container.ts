import type { RequestHandler } from "express";
import { CreateReadingUseCase } from "../application/use-cases/readings/create-reading.use-case";
import { DeleteReadingUseCase } from "../application/use-cases/readings/delete-reading.use-case";
import { GetReadingByIdUseCase } from "../application/use-cases/readings/get-reading-by-id.use-case";
import { ListReadingsUseCase } from "../application/use-cases/readings/list-readings.use-case";
import { UpdateReadingUseCase } from "../application/use-cases/readings/update-reading.use-case";
import { MAX_READINGS_PER_DAY } from "../domain/entities/glucose-reading.entity";
import type { IReadingRepository } from "../domain/interfaces/reading-repository.interface";
import { ReadingDate } from "../domain/value-objects/reading-date.vo";
import { PgReadingRepository } from "../infrastructure/repositories/pg-reading.repository";
import { ReadingController } from "../presentation/controllers/reading.controller";
import { createReadingRouter } from "../presentation/routers/reading.routes";
import { pool } from "../shared/config/db.config";
import { env } from "../shared/config/env";

export interface ReadingsModuleOptions {
  readingRepository?: IReadingRepository;
  authMiddleware: RequestHandler;
  getTodayDate?: () => string;
  maxReadingsPerDay?: number;
}

/**
 * Composition root for the glucose readings module.
 */
export function createReadingsModule(options: ReadingsModuleOptions) {
  const readingRepository =
    options.readingRepository ?? new PgReadingRepository(pool);
  const getTodayDate =
    options.getTodayDate ??
    (() => ReadingDate.todayInTimeZone(env.APP_TIMEZONE));
  const maxReadingsPerDay = options.maxReadingsPerDay ?? MAX_READINGS_PER_DAY;

  const createReadingUseCase = new CreateReadingUseCase(
    readingRepository,
    getTodayDate,
    maxReadingsPerDay,
  );
  const listReadingsUseCase = new ListReadingsUseCase(readingRepository);
  const getReadingByIdUseCase = new GetReadingByIdUseCase(readingRepository);
  const updateReadingUseCase = new UpdateReadingUseCase(
    readingRepository,
    getTodayDate,
    maxReadingsPerDay,
  );
  const deleteReadingUseCase = new DeleteReadingUseCase(readingRepository);

  const readingController = new ReadingController(
    createReadingUseCase,
    listReadingsUseCase,
    getReadingByIdUseCase,
    updateReadingUseCase,
    deleteReadingUseCase,
  );

  const readingRouter = createReadingRouter(
    readingController,
    options.authMiddleware,
  );

  return {
    readingRouter,
    readingController,
    readingRepository,
  };
}
