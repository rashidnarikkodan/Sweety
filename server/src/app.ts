import cookieParser from "cookie-parser";
import express, { type Express, type Router } from "express";
import helmet from "helmet";
import { createAuthModule } from "./container/auth.container";
import { errorHandler } from "./presentation/middlewares/error-handler.middleware";
import { notFoundHandler } from "./presentation/middlewares/not-found";
import { createApiRouter } from "./presentation/routers";
import { configCors } from "./shared/config/cors.config";

export interface AppDependencies {
  apiRouter?: Router;
}

/**
 * Creates and configures the Express application instance.
 */
export const createApp = (dependencies: AppDependencies = {}): Express => {
  const app = express();

  app.use(helmet());
  app.use(configCors());
  app.use(cookieParser());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  const apiRouter =
    dependencies.apiRouter ??
    createApiRouter({
      authRouter: createAuthModule().authRouter,
    });

  app.use("/api", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
