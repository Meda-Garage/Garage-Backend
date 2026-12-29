import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { ROLES, type Role } from '../constants/index.js';

const ALGORITHM = 'HS256';

const accessClaimsSchema = z.object({
  sub: z.string().min(1),
  sid: z.string().min(1),
  roles: z.array(z.enum(ROLES)),
});

/** What we put in an access token. Keep it small: no personal data. */
export interface AccessTokenClaims {
  /** User id */
  sub: string;
  /** Session id (one signed-in device, docs/04-database.md Session) */
  sid: string;
  roles: Role[];
}

export const signAccessToken = (claims: AccessTokenClaims): string =>
  jwt.sign({ sid: claims.sid, roles: claims.roles }, env.JWT_ACCESS_SECRET, {
    algorithm: ALGORITHM,
    subject: claims.sub,
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
    keyid: env.JWT_KEY_ID,
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });

/**
 * Checks signature, algorithm, issuer, audience and expiry, then the shape
 * of the claims. Throws on any problem; callers turn that into a 401.
 */
export const verifyAccessToken = (token: string): AccessTokenClaims => {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: [ALGORITHM],
    issuer: env.JWT_ISSUER,
    audience: env.JWT_AUDIENCE,
  });
  return accessClaimsSchema.parse(decoded);
};

/** SHA-256 hex. Use it to store and look up refresh tokens. */
export const hashToken = (token: string): string =>
  createHash('sha256').update(token, 'utf8').digest('hex');

export interface RefreshToken {
  /** Send this to the client (cookie or response body). Never store it. */
  token: string;
  /** Store this (Session.refreshTokenHash). */
  hash: string;
  expiresAt: Date;
}

/**
 * New opaque refresh token (256 random bits). Rotation and reuse detection
 * (docs/05-api-spec.md POST /auth/refresh) belong in session.service.
 */
export const generateRefreshToken = (now: Date = new Date()): RefreshToken => {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(now.getTime() + env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);
  return { token, hash: hashToken(token), expiresAt };
};
