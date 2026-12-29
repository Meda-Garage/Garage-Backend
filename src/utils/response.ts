/**
 * Response envelopes from docs/05-api-spec.md 5.1.
 *
 * Success: { statusCode, success: true, message, data }
 * Error:   { statusCode, success: false, message, errorCode, details, requestId }
 */

export class SuccessResponse<T = unknown> {
  readonly success = true as const;

  constructor(
    readonly statusCode: number,
    readonly message: string,
    readonly data: T,
  ) {}
}

export class ErrorResponse {
  readonly success = false as const;

  constructor(
    readonly statusCode: number,
    readonly message: string,
    readonly errorCode: string,
    readonly details: unknown[] = [],
    readonly requestId?: string,
  ) {}
}
