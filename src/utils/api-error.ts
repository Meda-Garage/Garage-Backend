import type { ErrorCode } from '../constants/index.js';

/**
 * An expected error that is safe to show to the client.
 * Throw it from controllers and services; the error middleware turns it
 * into the standard error envelope (docs/05-api-spec.md 5.1).
 *
 *   throw new ApiError(409, 'OUT_OF_STOCK', 'Item is out of stock', [{ listingId }]);
 */
class ApiError extends Error {
  constructor(
    readonly statusCode: number,
    readonly errorCode: ErrorCode | (string & {}),
    message: string,
    readonly details: unknown[] = [],
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = 'ApiError';
  }
}

export default ApiError;
