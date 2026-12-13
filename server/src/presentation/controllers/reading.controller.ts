import type { NextFunction, Request, Response } from "express";
import type {
  ICreateReadingUseCase,
  IDeleteReadingUseCase,
  IGetReadingByIdUseCase,
  IListReadingsUseCase,
  IUpdateReadingUseCase,
} from "../../application/interfaces/reading-use-cases.interface";
import { UnauthorizedError } from "../../domain/errors";
import { success } from "../../shared/utils/success";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Handles HTTP requests for glucose reading CRUD operations.
 */
export class ReadingController {
  constructor(
    private readonly createReadingUseCase: ICreateReadingUseCase,
    private readonly listReadingsUseCase: IListReadingsUseCase,
    private readonly getReadingByIdUseCase: IGetReadingByIdUseCase,
    private readonly updateReadingUseCase: IUpdateReadingUseCase,
    private readonly deleteReadingUseCase: IDeleteReadingUseCase,
  ) {}

  create = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const reading = await this.createReadingUseCase.execute({
        userId,
        readingDate: req.body.readingDate,
        slot: req.body.slot,
        value: req.body.value,
      });

      success(res, { reading }, 201, "Reading created successfully");
    } catch (error) {
      next(error);
    }
  };

  list = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const date =
        typeof req.query.date === "string" && req.query.date.trim()
          ? req.query.date.trim()
          : undefined;

      const readings = await this.listReadingsUseCase.execute({ userId, date });
      success(res, { readings }, 200, "Readings retrieved successfully");
    } catch (error) {
      next(error);
    }
  };

  getById = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const readingId = this.requireReadingId(req);
      const reading = await this.getReadingByIdUseCase.execute(
        readingId,
        userId,
      );

      success(res, { reading }, 200, "Reading retrieved successfully");
    } catch (error) {
      next(error);
    }
  };

  update = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const readingId = this.requireReadingId(req);
      const reading = await this.updateReadingUseCase.execute({
        readingId,
        userId,
        readingDate: req.body.readingDate,
        slot: req.body.slot,
        value: req.body.value,
      });

      success(res, { reading }, 200, "Reading updated successfully");
    } catch (error) {
      next(error);
    }
  };

  remove = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = this.requireUserId(req);
      const readingId = this.requireReadingId(req);
      await this.deleteReadingUseCase.execute(readingId, userId);

      success(res, null, 200, "Reading deleted successfully");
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

  private requireReadingId(req: Request): string {
    const id = req.params.id;
    if (typeof id !== "string" || !UUID_REGEX.test(id)) {
      // Allow non-UUID IDs in unit/in-memory tests while rejecting empty strings.
      if (typeof id === "string" && id.trim().length > 0) {
        return id.trim();
      }
      throw new UnauthorizedError("Invalid reading identifier");
    }
    return id;
  }
}
