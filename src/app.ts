import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { CSRF_HEADER, ERROR_CODE, HTTP_STATUS } from './constants/index.js';
import csrfProtection from './middlewares/csrf.middleware.js';
import errorMiddleware from './middlewares/error.middleware.js';
import { defaultLimiter } from './middlewares/rate-limit.middleware.js';
import requestId, { REQUEST_ID_HEADER } from './middlewares/request-id.middleware.js';
import systemRouter from './routes/system.routes.js';
import router from './routes/index.js';
import ApiError from './utils/api-error.js';
import logger from './utils/logger.js';

/** Builds the Express app. No `listen` here (see server.ts). */
export const createApp = () => {
  const app = express();

  // Real client IP behind N proxies (rate limiting and logs depend on it).
  app.set('trust proxy', env.TRUST_PROXY_HOPS);
  app.disable('x-powered-by');

  app.use(requestId);
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.id,
      customProps: (req) => ({ clientRequestId: (req as express.Request).clientRequestId }),
      customLogLevel: (_req, res, err) =>
        err || res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info',
      autoLogging: { ignore: (req) => req.url === '/health' || req.url === '/ready' },
    }),
  );

  // Security headers. This is a JSON API, so the strictest CSP is fine.
  app.use(
    helmet({
      contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    }),
  );
  app.use((_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex');
    next();
  });

  // CORS: only the web dashboards, exact origins, cookies allowed (docs/05-api-spec.md 5.1).
  app.use(
    cors({
      origin: env.CORS_ORIGINS,
      credentials: true,
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'Accept-Language',
        'Idempotency-Key',
        CSRF_HEADER,
        REQUEST_ID_HEADER,
      ],
      exposedHeaders: [REQUEST_ID_HEADER, 'Retry-After'],
      maxAge: 600,
    }),
  );

  // Health checks come before the rate limiter so load balancers are never blocked.
  app.use(systemRouter);

  app.use(defaultLimiter);
  app.use(express.json({ limit: '16kb' }));
  app.use(express.urlencoded({ extended: false, limit: '16kb' }));
  app.use(cookieParser());
  app.use(csrfProtection);

  app.use('/api/v1', router);

  app.use((req, _res, next) => {
    next(
      new ApiError(
        HTTP_STATUS.NOT_FOUND,
        ERROR_CODE.NOT_FOUND,
        `Route ${req.method} ${req.path} not found`,
      ),
    );
  });

  app.use(errorMiddleware);

  return app;
};

const app = createApp();

export default app;
