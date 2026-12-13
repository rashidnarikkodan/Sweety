import type { NextFunction, Request, Response } from "express";
import type {
  IGetDailyReportUseCase,
  IGetMonthToDateReportUseCase,
  IGetPreviousMonthReportUseCase,
} from "../../application/interfaces/report-use-cases.interface";
import { UnauthorizedError } from "../../domain/errors";
import { success } from "../../shared/utils/success";

/**
 * Handles HTTP requests for glucose summary reports.
 */
export class ReportController {
  constructor(
    private readonly getDailyReportUseCase: IGetDailyReportUseCase,
    private readonly getMonthToDateReportUseCase: IGetMonthToDateReportUseCase,
    private readonly getPreviousMonthReportUseCase: IGetPreviousMonthReportUseCase,
  ) {}

  daily = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const date = this.extractDateParam(req);
      const report = await this.getDailyReportUseCase.execute(userId, date);
      success(res, { report }, 200, "Daily report generated successfully");
    } catch (error) {
      next(error);
    }
  };

  monthToDate = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const date = this.extractDateParam(req);
      const report = await this.getMonthToDateReportUseCase.execute(
        userId,
        date,
      );
      success(
        res,
        { report },
        200,
        "Month-to-date report generated successfully",
      );
    } catch (error) {
      next(error);
    }
  };

  previousMonth = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const date = this.extractDateParam(req);
      const report = await this.getPreviousMonthReportUseCase.execute(
        userId,
        date,
      );
      success(
        res,
        { report },
        200,
        "Previous-month report generated successfully",
      );
    } catch (error) {
      next(error);
    }
  };

  private requireUserId(req: Request): string {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedError("Authentication required");
    }
    return userId;
  }

  private extractDateParam(req: Request): string | undefined {
    return typeof req.query.date === "string" && req.query.date.trim()
      ? req.query.date.trim()
      : undefined;
  }
}
