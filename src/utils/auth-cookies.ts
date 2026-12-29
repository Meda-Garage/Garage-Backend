import { randomBytes } from 'node:crypto';
import type { CookieOptions, Response } from 'express';
import { env } from '../config/env.js';
import { AUTH_COOKIE, REFRESH_COOKIE_PATH } from '../constants/index.js';

/**
 * Cookie settings for the web dashboards (docs/05-api-spec.md 5.1.1):
 * httpOnly (no JavaScript access), Secure, SameSite=Strict.
 * The `csrf` cookie is the one exception: the web app must read it and send it
 * back in the X-CSRF-Token header (see csrf.middleware.ts).
 * Only controllers should call these (services must not touch cookies).
 */
const baseOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.COOKIE_SECURE,
  sameSite: 'strict',
  domain: env.COOKIE_DOMAIN,
});

const accessCookieOptions = (): CookieOptions => ({ ...baseOptions(), path: '/' });

// The refresh token is only sent to /api/v1/auth, so normal API calls never carry it.
const refreshCookieOptions = (): CookieOptions => ({ ...baseOptions(), path: REFRESH_COOKIE_PATH });

const csrfCookieOptions = (): CookieOptions => ({ ...baseOptions(), httpOnly: false, path: '/' });

const durationToMs = (value: string): number => {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) throw new Error(`Bad duration: ${value}`);
  const unit = { s: 1_000, m: 60_000, h: 3_600_000, d: 86_400_000 }[
    match[2] as 's' | 'm' | 'h' | 'd'
  ];
  return Number(match[1]) * unit;
};

/**
 * Sets the access, refresh and CSRF cookies. Returns the CSRF token so the
 * controller can also put it in the response body if the web app wants it.
 */
export const setAuthCookies = (
  res: Response,
  tokens: { accessToken: string; refreshToken: string; refreshExpiresAt: Date },
): { csrfToken: string } => {
  const csrfToken = randomBytes(32).toString('base64url');

  res.cookie(AUTH_COOKIE.ACCESS, tokens.accessToken, {
    ...accessCookieOptions(),
    maxAge: durationToMs(env.JWT_ACCESS_EXPIRES_IN),
  });
  res.cookie(AUTH_COOKIE.REFRESH, tokens.refreshToken, {
    ...refreshCookieOptions(),
    expires: tokens.refreshExpiresAt,
  });
  res.cookie(AUTH_COOKIE.CSRF, csrfToken, {
    ...csrfCookieOptions(),
    expires: tokens.refreshExpiresAt,
  });

  return { csrfToken };
};

export const clearAuthCookies = (res: Response): void => {
  // Options must match the ones used to set the cookie, or the browser keeps it.
  res.clearCookie(AUTH_COOKIE.ACCESS, accessCookieOptions());
  res.clearCookie(AUTH_COOKIE.REFRESH, refreshCookieOptions());
  res.clearCookie(AUTH_COOKIE.CSRF, csrfCookieOptions());
};
