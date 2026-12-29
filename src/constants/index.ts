export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  UNPROCESSABLE_ENTITY: 422,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

export type HttpStatus = (typeof HTTP_STATUS)[keyof typeof HTTP_STATUS];

/**
 * Machine-readable error codes. The apps show their own translated text
 * for each code (docs/05-api-spec.md 5.5). Add new codes from that list
 * when you need them.
 */
export const ERROR_CODE = {
  VALIDATION_FAILED: 'VALIDATION_FAILED',
  BAD_REQUEST: 'BAD_REQUEST',
  INVALID_JSON: 'INVALID_JSON',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  FORBIDDEN: 'FORBIDDEN',
  CSRF_FAILED: 'CSRF_FAILED',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE];

/** Roles from docs/04-database.md (RoleAssignment.role). */
export const ROLES = [
  'customer',
  'merchant_owner',
  'merchant_staff',
  'rider',
  'field_agent',
  'call_center',
  'admin_ops',
  'finance',
  'super_admin',
] as const;

export type Role = (typeof ROLES)[number];

export const AUTH_COOKIE = {
  ACCESS: 'access_token',
  REFRESH: 'refresh_token',
  /** Readable by the web app's JavaScript; sent back in the X-CSRF-Token header. */
  CSRF: 'csrf',
} as const;

export const CSRF_HEADER = 'X-CSRF-Token';

/** The refresh cookie is only sent to the auth routes. */
export const REFRESH_COOKIE_PATH = '/api/v1/auth';
