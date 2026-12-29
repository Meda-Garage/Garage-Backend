import { timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { AUTH_COOKIE, CSRF_HEADER, ERROR_CODE, HTTP_STATUS } from '../constants/index.js';
import ApiError from '../utils/api-error.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const sameValue = (a: string, b: string): boolean => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

/**
 * CSRF double submit for the web dashboards (docs/05-api-spec.md 5.1.1).
 *
 * A state-changing request (POST, PUT, PATCH, DELETE) that carries an auth
 * cookie must also send the X-CSRF-Token header with the same value as the
 * readable `csrf` cookie. Another site cannot read that cookie, so it cannot
 * send the header. Requests without auth cookies (mobile apps with a Bearer
 * token, public calls) are not affected.
 */
const csrfProtection = (req: Request, _res: Response, next: NextFunction) => {
  if (SAFE_METHODS.has(req.method)) return next();

  const cookies = (req.cookies ?? {}) as Record<string, unknown>;
  const usesCookieAuth = Boolean(cookies[AUTH_COOKIE.ACCESS] || cookies[AUTH_COOKIE.REFRESH]);
  if (!usesCookieAuth) return next();

  const fromCookie = cookies[AUTH_COOKIE.CSRF];
  const fromHeader = req.get(CSRF_HEADER);
  if (typeof fromCookie === 'string' && fromHeader && sameValue(fromCookie, fromHeader)) {
    return next();
  }

  return next(
    new ApiError(HTTP_STATUS.FORBIDDEN, ERROR_CODE.CSRF_FAILED, 'Missing or invalid CSRF token'),
  );
};

export default csrfProtection;
