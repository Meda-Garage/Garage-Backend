import type { Server } from 'node:http';
import app from './app.js';
import { prisma } from './config/db.js';
import { env } from './config/env.js';
import logger from './utils/logger.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;

let server: Server | undefined;
let shuttingDown = false;

/**
 * Graceful shutdown: stop taking new connections, let open requests finish,
 * close the database pool, then exit. Forces exit after 10 seconds.
 */
const shutdown = (reason: string, exitCode: number) => {
  if (shuttingDown) {
    logger.warn({ reason }, 'Shutdown already in progress');
    return;
  }
  shuttingDown = true;
  logger.warn({ reason }, 'Shutting down');

  const forceExit = setTimeout(() => {
    logger.fatal('Graceful shutdown took too long, forcing exit');
    server?.closeAllConnections();
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);
  forceExit.unref();

  const closeDatabase = async (code: number) => {
    try {
      await prisma.$disconnect();
      logger.info('Database disconnected');
    } catch (err) {
      logger.error({ err }, 'Database disconnect failed');
      code = 1;
    }
    process.exit(code);
  };

  if (!server) {
    void closeDatabase(exitCode);
    return;
  }

  server.close((err) => {
    if (err) logger.error({ err }, 'Error while closing the HTTP server');
    else logger.info('HTTP server closed');
    void closeDatabase(err ? 1 : exitCode);
  });
  // Drop idle keep-alive sockets so close() does not wait for them.
  server.closeIdleConnections();
};

process.on('SIGTERM', () => shutdown('SIGTERM', 0));
process.on('SIGINT', () => shutdown('SIGINT', 0));

// A crash outside a request handler: log it and exit with an error code.
process.on('uncaughtException', (err) => {
  logger.fatal({ err }, 'Uncaught exception');
  shutdown('uncaughtException', 1);
});
process.on('unhandledRejection', (reason) => {
  logger.fatal({ err: reason }, 'Unhandled promise rejection');
  shutdown('unhandledRejection', 1);
});

const start = async () => {
  try {
    await prisma.$connect();
    logger.info('Database connected');
  } catch (err) {
    logger.fatal({ err }, 'Could not connect to the database');
    process.exit(1);
  }

  server = app.listen(env.PORT, (err?: Error) => {
    if (err) {
      logger.fatal({ err }, 'HTTP server failed to start');
      process.exit(1);
    }
    logger.info(`Server listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  // Keep-alive must be longer than the load balancer idle timeout (often 60s).
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  server.requestTimeout = 30_000;
};

void start();
