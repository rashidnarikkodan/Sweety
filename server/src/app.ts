import cookieParser from "cookie-parser";
import express, { type Express } from "express";
import helmet from "helmet";
import { errorHandler } from "./presentation/middlewares/error-handler.middleware";
import { notFoundHandler } from "./presentation/middlewares/not-found";
import apiRouter from "./presentation/routers";
import { configCors } from "./shared/config/cors.config";
import { configMorgan } from "./shared/config/morgan.config";

/**
 * Creates and configures the Express application instance.
 */
export const createApp = (): Express => {
  const app = express();

  app.use(helmet());
  app.use(configCors());
  app.use(configMorgan());
  app.use(cookieParser());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.use("/api", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
