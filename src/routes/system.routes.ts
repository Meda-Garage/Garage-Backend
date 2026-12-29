import { Router } from 'express';
import { prisma } from '../config/db.js';
import { ERROR_CODE, HTTP_STATUS } from '../constants/index.js';
import { ErrorResponse, SuccessResponse } from '../utils/response.js';

const DB_CHECK_TIMEOUT_MS = 2_000;

const router = Router();

/** Liveness: the process is up. Never touches the database. */
router.get('/health', (_req, res) => {
  res.status(HTTP_STATUS.OK).json(new SuccessResponse(HTTP_STATUS.OK, 'OK', { status: 'ok' }));
});

/** Readiness: the app can serve traffic (database reachable). */
router.get('/ready', async (req, res) => {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(new Error('Database check timed out')),
          DB_CHECK_TIMEOUT_MS,
        );
      }),
    ]);
    res
      .status(HTTP_STATUS.OK)
      .json(new SuccessResponse(HTTP_STATUS.OK, 'Ready', { status: 'ready', database: 'up' }));
  } catch (err) {
    req.log?.error({ err }, 'Readiness check failed');
    res
      .set('Retry-After', '10')
      .status(HTTP_STATUS.SERVICE_UNAVAILABLE)
      .json(
        new ErrorResponse(
          HTTP_STATUS.SERVICE_UNAVAILABLE,
          'Not ready',
          ERROR_CODE.SERVICE_UNAVAILABLE,
          [{ field: 'database', message: 'Database is not reachable' }],
          String(req.id),
        ),
      );
  } finally {
    clearTimeout(timer);
  }
});

export default router;
