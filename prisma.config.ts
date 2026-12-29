import 'dotenv/config';
import { defineConfig } from 'prisma/config';

// `prisma generate` does not need a database, so DATABASE_URL may be empty
// there (for example in the Docker build). Commands that talk to the
// database (migrate, studio) fail with a clear error if it is missing.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: process.env.DATABASE_URL ?? '',
  },
});
