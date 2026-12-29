import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export const REQUEST_ID_HEADER = 'X-Request-Id';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * The server always makes its own request id, returns it in X-Request-Id, and
 * pino-http writes it to every log line (NFR-60). An id sent by the client is
 * kept as `req.clientRequestId` only if it is a valid UUID (stops log injection).
 */
const requestId = (req: Request, res: Response, next: NextFunction) => {
  const incoming = req.get(REQUEST_ID_HEADER);
  if (incoming && UUID.test(incoming)) req.clientRequestId = incoming;

  req.id = randomUUID();
  res.setHeader(REQUEST_ID_HEADER, req.id);
  next();
};

export default requestId;
