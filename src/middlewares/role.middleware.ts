import type { NextFunction, Request, Response } from 'express';
import { ERROR_CODE, HTTP_STATUS, type Role } from '../constants/index.js';
import ApiError from '../utils/api-error.js';

/**
 * Allows the request only if the signed-in user has at least one of the roles.
 * Use after `authenticate`. Checked on the server every time (FR-035).
 */
export const requireRole =
  (...allowed: Role[]) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(
        new ApiError(
          HTTP_STATUS.UNAUTHORIZED,
          ERROR_CODE.UNAUTHENTICATED,
          'Authentication required',
        ),
      );
    }
    if (!req.user.roles.some((role) => allowed.includes(role))) {
      return next(
        new ApiError(
          HTTP_STATUS.FORBIDDEN,
          ERROR_CODE.FORBIDDEN,
          'You do not have access to this action',
        ),
      );
    }
    return next();
  };
