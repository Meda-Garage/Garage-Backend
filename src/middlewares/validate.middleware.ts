import type { NextFunction, Request, Response } from 'express';
import type { z } from 'zod';
import { ERROR_CODE, HTTP_STATUS } from '../constants/index.js';
import ApiError from '../utils/api-error.js';

export interface RequestSchemas {
  body?: z.ZodType;
  params?: z.ZodType;
  query?: z.ZodType;
}

/**
 * Validates body, params and query with Zod and replaces them with the parsed
 * values (defaults applied, unknown keys stripped if the schema strips them).
 *
 * Express 5 makes `req.query` a read-only getter, so the parsed query goes to
 * `req.validatedQuery` (docs/07-folder-structure.md). Read it like this:
 *   const query = req.validatedQuery as z.infer<typeof listQuery>;
 */
const validate =
  (schemas: RequestSchemas) => async (req: Request, _res: Response, next: NextFunction) => {
    const details: { field: string; message: string }[] = [];

    for (const part of ['params', 'query', 'body'] as const) {
      const schema = schemas[part];
      if (!schema) continue;

      const result = await schema.safeParseAsync(req[part]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({ field: [part, ...issue.path].join('.'), message: issue.message });
        }
        continue;
      }

      if (part === 'query') req.validatedQuery = result.data;
      else if (part === 'params') req.params = result.data as Request['params'];
      else req.body = result.data;
    }

    if (details.length > 0) {
      return next(
        new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          ERROR_CODE.VALIDATION_FAILED,
          'Validation failed',
          details,
        ),
      );
    }
    return next();
  };

export default validate;
