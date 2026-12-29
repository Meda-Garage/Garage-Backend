import type { Request, Response } from 'express';
import { rateLimit, type Options } from 'express-rate-limit';
import { ERROR_CODE, HTTP_STATUS } from '../constants/index.js';
import { ErrorResponse } from '../utils/response.js';

// NOTE: the default store is in memory, so limits are per instance. Before
// running more than one instance, move to a shared store (docs/05-api-spec.md 5.4, NFR-11).

const limitHandler =
  (message: string) => (req: Request, res: Response, _next: unknown, options: Options) => {
    res
      .status(options.statusCode)
      .json(
        new ErrorResponse(options.statusCode, message, ERROR_CODE.RATE_LIMITED, [], String(req.id)),
      );
  };

/** General limit for all API routes. */
export const defaultLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
  handler: limitHandler('Too many requests, please try again later.'),
});

/** Password sign-in per IP: 20 per minute (docs/05-api-spec.md 5.4). */
export const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  statusCode: HTTP_STATUS.TOO_MANY_REQUESTS,
  handler: limitHandler('Too many sign-in attempts, please try again later.'),
});
