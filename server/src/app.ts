import express, { type Express } from 'express';
import { configCors } from './shared/config/cors.config.js';
import cookieParser from 'cookie-parser';
import { errorHandler } from './presentation/middlewares/error-handler.middleware.js';
import { notFoundHandler } from './presentation/middlewares/not-found.js';
import routes from './presentation/routers'

// Function for create and configure the Express application instance.
export const createApp = (): Express => {
  const app = express();

  app.use(configCors());
  app.use(cookieParser())
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  //Routes
  app.use('/api',routes)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app;
};