import type { RequestHandler } from "express";
import { GetDailyReportUseCase } from "../application/use-cases/reports/get-daily-report.use-case";
import { GetMonthToDateReportUseCase } from "../application/use-cases/reports/get-month-to-date-report.use-case";
import { GetPreviousMonthReportUseCase } from "../application/use-cases/reports/get-previous-month-report.use-case";
import type { IReadingRepository } from "../domain/interfaces/reading-repository.interface";
import { ReadingDate } from "../domain/value-objects/reading-date.vo";
import { PgReadingRepository } from "../infrastructure/repositories/pg-reading.repository";
import { ReportController } from "../presentation/controllers/report.controller";
import { createReportRouter } from "../presentation/routers/report.routes";
import { pool } from "../shared/config/db.config";
import { env } from "../shared/config/env";

export interface ReportsModuleOptions {
  readingRepository?: IReadingRepository;
  authMiddleware: RequestHandler;
  getTodayDate?: () => string;
}

/**
 * Composition root for the glucose reports module.
 */
export function createReportsModule(options: ReportsModuleOptions) {
  const readingRepository =
    options.readingRepository ?? new PgReadingRepository(pool);
  const getTodayDate =
    options.getTodayDate ??
    (() => ReadingDate.todayInTimeZone(env.APP_TIMEZONE));

  const getDailyReportUseCase = new GetDailyReportUseCase(
    readingRepository,
    getTodayDate,
  );
  const getMonthToDateReportUseCase = new GetMonthToDateReportUseCase(
    readingRepository,
    getTodayDate,
  );
  const getPreviousMonthReportUseCase = new GetPreviousMonthReportUseCase(
    readingRepository,
    getTodayDate,
  );

  const reportController = new ReportController(
    getDailyReportUseCase,
    getMonthToDateReportUseCase,
    getPreviousMonthReportUseCase,
  );

  const reportRouter = createReportRouter(
    reportController,
    options.authMiddleware,
  );

  return {
    reportRouter,
    reportController,
    readingRepository,
  };
}
