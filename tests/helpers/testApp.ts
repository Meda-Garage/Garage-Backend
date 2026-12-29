import cookieParser from 'cookie-parser';
import express, { type Router } from 'express';
import errorMiddleware from '../../src/middlewares/error.middleware.js';
import requestId from '../../src/middlewares/request-id.middleware.js';

/** Small app with the real request-id, parsers and error middleware around a test router. */
export const buildTestApp = (router: Router) => {
  const app = express();
  app.use(requestId);
  app.use(express.json());
  app.use(cookieParser());
  app.use(router);
  app.use(errorMiddleware);
  return app;
};
