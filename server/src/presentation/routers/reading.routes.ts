import { Router, type RequestHandler } from "express";
import type { ReadingController } from "../controllers/reading.controller";
import { validateBody } from "../middlewares/validate.middleware";
import {
  createReadingSchema,
  updateReadingSchema,
} from "../validators/reading.validator";

/**
 * Creates the authenticated /api/readings router.
 */
export function createReadingRouter(
  readingController: ReadingController,
  authMiddleware: RequestHandler,
): Router {
  const router = Router();

  router.use(authMiddleware);

  router.get("/", readingController.list);
  router.post("/", validateBody(createReadingSchema), readingController.create);
  router.get("/:id", readingController.getById);
  router.patch(
    "/:id",
    validateBody(updateReadingSchema),
    readingController.update,
  );
  router.delete("/:id", readingController.remove);

  return router;
}
