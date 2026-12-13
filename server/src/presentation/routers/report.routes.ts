import { Router, type RequestHandler } from "express";
import type { ReportController } from "../controllers/report.controller";

/**
 * Creates the authenticated /api/reports router.
 */
export function createReportRouter(
  reportController: ReportController,
  authMiddleware: RequestHandler,
): Router {
  const router = Router();

  router.use(authMiddleware);

  router.get("/daily", reportController.daily);
  router.get("/month-to-date", reportController.monthToDate);
  router.get("/previous-month", reportController.previousMonth);

  return router;
}
