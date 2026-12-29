import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { ERROR_CODE, HTTP_STATUS } from '../constants/index.js';
import ApiError from '../utils/api-error.js';
import { ErrorResponse } from '../utils/response.js';

/** Errors thrown by body-parser (express.json) carry `type` and `status`. */
interface HttpLikeError extends Error {
  status?: number;
  statusCode?: number;
  type?: string;
  expose?: boolean;
}

const toApiError = (err: HttpLikeError): ApiError | undefined => {
  if (err instanceof ApiError) return err;

  switch (err.type) {
    case 'entity.parse.failed':
      return new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        ERROR_CODE.INVALID_JSON,
        'Request body is not valid JSON',
      );
    case 'entity.too.large':
      return new ApiError(
        HTTP_STATUS.PAYLOAD_TOO_LARGE,
        ERROR_CODE.PAYLOAD_TOO_LARGE,
        'Request body is too large',
      );
  }

  // Other 4xx errors from Express libraries that are marked safe to show.
  const status = err.status ?? err.statusCode;
  if (status && status >= 400 && status < 500 && err.expose) {
    const code = status === HTTP_STATUS.NOT_FOUND ? ERROR_CODE.NOT_FOUND : ERROR_CODE.BAD_REQUEST;
    return new ApiError(status, code, err.message);
  }
  return undefined;
};

// Express needs all 4 arguments to treat this as an error handler.
const errorMiddleware = (err: HttpLikeError, req: Request, res: Response, _next: NextFunction) => {
  const requestId = String(req.id);
  const known = toApiError(err);

  if (known) {
    // pino-http already logs the 4xx response line; keep details at debug level.
    req.log?.debug({ err, errorCode: known.errorCode }, known.message);
    return res
      .status(known.statusCode)
      .json(
        new ErrorResponse(
          known.statusCode,
          known.message,
          known.errorCode,
          known.details,
          requestId,
        ),
      );
  }

  // Unexpected error: log everything, show the client nothing internal.
  req.log?.error({ err }, 'Unhandled error');
  const message = env.NODE_ENV === 'production' ? 'Internal server error' : err.message;
  return res
    .status(HTTP_STATUS.INTERNAL_SERVER_ERROR)
    .json(
      new ErrorResponse(
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        message,
        ERROR_CODE.INTERNAL_ERROR,
        [],
        requestId,
      ),
    );
};

export default errorMiddleware;
