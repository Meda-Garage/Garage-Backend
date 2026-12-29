import type { NextFunction, Request, Response } from 'express';
import { AUTH_COOKIE, ERROR_CODE, HTTP_STATUS } from '../constants/index.js';
import { verifyAccessToken } from '../security/tokens.js';
import ApiError from '../utils/api-error.js';

/**
 * Reads the access token from the httpOnly cookie (web dashboards) or the
 * `Authorization: Bearer` header (mobile apps), see docs/05-api-spec.md 5.1.1.
 *
 * TODO(auth): once the User and Session models exist, also check that the
 * account is active and the session is not revoked (docs/05-api-spec.md 5.1.1).
 */
const readAccessToken = (req: Request): string | undefined => {
  const fromCookie: unknown = req.cookies?.[AUTH_COOKIE.ACCESS];
  if (typeof fromCookie === 'string' && fromCookie.length > 0) return fromCookie;

  const header = req.get('authorization');
  if (header) {
    const [scheme, token] = header.split(' ');
    if (scheme?.toLowerCase() === 'bearer' && token) return token;
  }
  return undefined;
};

const authenticate = (req: Request, _res: Response, next: NextFunction) => {
  const token = readAccessToken(req);
  if (!token) {
    return next(
      new ApiError(HTTP_STATUS.UNAUTHORIZED, ERROR_CODE.UNAUTHENTICATED, 'Authentication required'),
    );
  }

  try {
    const claims = verifyAccessToken(token);
    req.user = { id: claims.sub, sessionId: claims.sid, roles: claims.roles };
    return next();
  } catch (error) {
    return next(
      new ApiError(
        HTTP_STATUS.UNAUTHORIZED,
        ERROR_CODE.UNAUTHENTICATED,
        'Invalid or expired token',
        [],
        { cause: error },
      ),
    );
  }
};

export default authenticate;
