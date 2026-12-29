import type { Role } from '../constants/index.js';

export interface AuthUser {
  id: string;
  sessionId: string;
  roles: Role[];
}

declare global {
  // Express request augmentation. `req.id` (request id) comes from pino-http's types.
  namespace Express {
    interface Request {
      /** Request id sent by the client, kept only if it is a UUID. */
      clientRequestId?: string;
      /** Set by the auth middleware. */
      user?: AuthUser;
      /** Parsed query from the validate middleware (Express 5 `req.query` is read-only). */
      validatedQuery?: unknown;
    }
  }
}

export {};
