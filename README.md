# Meda Garage Backend

The REST API for Meda Garage. It is built with Express 5, TypeScript, Prisma and PostgreSQL.

The full design is in [`docs/`](docs). Read these first:

- [04 Database](docs/04-database.md)
- [05 API spec](docs/05-api-spec.md)
- [07 Folder structure](docs/07-folder-structure.md)
- [09 Test plan](docs/09-test-plann.md)

---

## Tech stack

| Part         | Tool                                    | Version     |
| ------------ | --------------------------------------- | ----------- |
| Runtime      | Node.js LTS                             | 22          |
| Web server   | Express                                 | 5.3         |
| Language     | TypeScript (strict)                     | 6.0         |
| Database     | PostgreSQL                              | 16          |
| ORM          | Prisma (`prisma-client` generator + pg) | 7.10        |
| Validation   | Zod                                     | 4           |
| Auth tokens  | jsonwebtoken + httpOnly cookies         | 9           |
| Logging      | Pino + pino-http                        | 10 / 11     |
| Security     | helmet, cors, express-rate-limit        | 9 / 2 / 8   |
| Tests        | Vitest + Supertest                      | 5 / 7       |
| Code quality | ESLint (typescript-eslint), Prettier    | 10 / 3      |
| Git hooks    | Husky, lint-staged, commitlint          | 9 / 17 / 21 |

---

## What you need

- **Node.js 22** (run `nvm use` in this folder, it reads `.nvmrc`)
- **Docker** (for PostgreSQL)

---

## Getting started

```bash
git clone https://github.com/Meda-Garage/Garage-Backend.git
```

```bash
cd Garage-Backend
```

```bash
nvm use
```

```bash
npm install
```

`npm install` also generates the Prisma client and turns on the Git hooks.

Create your `.env` file:

```bash
cp .env.example .env
```

Open `.env` and set `JWT_ACCESS_SECRET` (at least 32 characters). You can make one with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Start PostgreSQL:

```bash
docker compose up -d
```

Apply the database migrations:

```bash
npm run prisma:migrate
```

Start the server (it restarts when you save a file):

```bash
npm run dev
```

Check that it works: open <http://localhost:3000/health> and <http://localhost:3000/ready>.

---

## Scripts

| Command                   | What it does                                               |
| ------------------------- | ---------------------------------------------------------- |
| `npm run dev`             | Start the server in watch mode                             |
| `npm run build`           | Compile TypeScript to `dist/`                              |
| `npm start`               | Run the compiled server                                    |
| `npm run typecheck`       | Type check without building                                |
| `npm run lint`            | ESLint. Any warning fails.                                 |
| `npm run lint:fix`        | ESLint and fix what it can                                 |
| `npm run format`          | Format all files with Prettier                             |
| `npm run format:check`    | Check formatting only                                      |
| `npm test`                | Run all tests once                                         |
| `npm run test:watch`      | Run tests in watch mode                                    |
| `npm run test:coverage`   | Run tests with a coverage report (`coverage/`)             |
| `npm run check`           | Lint, format check, typecheck and tests (same as pre-push) |
| `npm run prisma:generate` | Generate the Prisma client into `src/generated/prisma`     |
| `npm run prisma:validate` | Check `schema.prisma`                                      |
| `npm run prisma:migrate`  | Create and apply a migration (development)                 |
| `npm run prisma:deploy`   | Apply migrations (CI, staging, production)                 |
| `npm run prisma:studio`   | Open Prisma Studio                                         |

---

## Environment variables

All variables are checked at startup in `src/config/env.ts`. If one is missing or wrong, the
server stops and prints which one.

| Name                     | Required | Default                   | Notes                                                            |
| ------------------------ | -------- | ------------------------- | ---------------------------------------------------------------- |
| `NODE_ENV`               | no       | `development`             | `development`, `test` or `production`                            |
| `PORT`                   | no       | `3000`                    |                                                                  |
| `LOG_LEVEL`              | no       | `debug` / `info` in prod  | `silent` in tests                                                |
| `TRUST_PROXY_HOPS`       | no       | `0`                       | Number of proxies in front of the app. Usually `1` in the cloud. |
| `DATABASE_URL`           | **yes**  |                           | `postgresql://...`                                               |
| `JWT_ACCESS_SECRET`      | **yes**  |                           | At least 32 characters                                           |
| `JWT_ACCESS_EXPIRES_IN`  | no       | `15m`                     | Access token lifetime                                            |
| `JWT_ISSUER`             | no       | `meda-garage-api`         |                                                                  |
| `JWT_AUDIENCE`           | no       | `meda-garage-apps`        |                                                                  |
| `JWT_KEY_ID`             | no       | `v1`                      | `kid` header, for key rotation later                             |
| `REFRESH_TOKEN_TTL_DAYS` | no       | `30`                      | Refresh token lifetime                                           |
| `CORS_ORIGINS`           | no       | empty (no browser access) | Comma separated, exact origins. `*` is refused.                  |
| `COOKIE_SECURE`          | no       | `true` in production      | Must be `true` in production                                     |
| `COOKIE_DOMAIN`          | no       |                           | Only if the dashboards are on another subdomain                  |

Never commit `.env`. Production secrets live in the secrets manager.

---

## Project structure

```text
prisma/
  schema.prisma         Database schema
  migrations/           Migrations (created by `npm run prisma:migrate`)
src/
  app.ts                Builds the Express app (no listen)
  server.ts             Starts the server, graceful shutdown
  config/               env.ts (checked env), db.ts (Prisma client)
  constants/            HTTP status, error codes, roles, cookie names
  generated/prisma/     Generated Prisma client (not in Git)
  middlewares/          auth, role, validate, rate-limit, request-id, error
  routes/               Route wiring only (system.routes.ts, index.ts)
  security/             tokens.ts (access JWT, refresh token, hashing)
  types/                express.d.ts: req.user, req.validatedQuery
  utils/                api-error, response, auth-cookies, logger
tests/                  Same folders as src/ (one test file per source file)
```

Layer rules (what each folder may call) are in
[docs/07-folder-structure.md, 7.1.2](docs/07-folder-structure.md). When you add a file, add it
to that doc in the same PR.

---

## API basics

These rules come from [docs/05-api-spec.md, 5.1](docs/05-api-spec.md).

- Base path: `/api/v1`
- Health: `GET /health` (process is up) and `GET /ready` (database is reachable, else `503`
  with `Retry-After`). They are at the root, not under `/api/v1`.
- Every response has an `X-Request-Id` header made by the server. The same id is in every log
  line. If the client sends its own `X-Request-Id` and it is a UUID, it is logged as
  `clientRequestId`.
- JSON body limit: 16 KB. Files never go through the API body; they use signed upload URLs.

Success:

```json
{ "statusCode": 200, "success": true, "message": "OK", "data": {} }
```

Error:

```json
{
  "statusCode": 400,
  "success": false,
  "message": "Validation failed",
  "errorCode": "VALIDATION_FAILED",
  "details": [{ "field": "body.phone", "message": "Invalid input" }],
  "requestId": "6f1c..."
}
```

Throw an `ApiError(status, errorCode, message, details?)` for expected errors. The error middleware builds the response:

```ts
throw new ApiError(409, 'OUT_OF_STOCK', 'Item is out of stock', [{ listingId }]);
```

Express 5 catches errors from `async` handlers by itself, so you do not need an `asyncHandler`
wrapper.

### Validation

Use `validate()` with Zod schemas. In Express 5 `req.query` cannot be changed, so the parsed
query is in `req.validatedQuery`:

```ts
const listQuery = z.object({ limit: z.coerce.number().int().max(50).default(20) });

router.get('/shops', validate({ query: listQuery }), (req, res) => {
  const { limit } = req.validatedQuery as z.infer<typeof listQuery>;
  // ...
});
```

`req.body` and `req.params` are replaced with the parsed values.

---

## Authentication

The plan is in [docs/05-api-spec.md, 5.1.1](docs/05-api-spec.md):

| Client         | Access token                    | Refresh token                                        |
| -------------- | ------------------------------- | ---------------------------------------------------- |
| Web dashboards | `access_token` cookie           | `refresh_token` cookie (only sent to `/api/v1/auth`) |
| Mobile apps    | `Authorization: Bearer <token>` | In the body of `POST /auth/refresh`                  |

Both cookies are `httpOnly` (JavaScript cannot read them), `SameSite=Strict`, and `Secure` in
production.

**CSRF protection (web only).** Sign-in also sets a readable `csrf` cookie. For every `POST`,
`PUT`, `PATCH` or `DELETE`, the web app must send that value in the `X-CSRF-Token` header. If a
request carries an auth cookie and the header is missing or wrong, the API returns
`403 CSRF_FAILED`. Mobile apps use the Bearer header and are not affected.

```ts
// Web app (browser) example
const csrf = document.cookie.match(/(?:^|; )csrf=([^;]+)/)?.[1];
await fetch('/api/v1/orders', {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf ?? '' },
  body: JSON.stringify(order),
});
```

What is ready now:

- `src/security/tokens.ts`: `signAccessToken`, `verifyAccessToken` (HS256 only, issuer and
  audience checked, `kid` header, 15 minutes), `generateRefreshToken` (random 256-bit value plus its SHA-256
  hash), `hashToken`. Store only the hash.
- `src/utils/auth-cookies.ts`: `setAuthCookies(res, ...)` (sets access, refresh and `csrf`
  cookies) and `clearAuthCookies(res)`. Only controllers should call these.
- `csrfProtection` middleware: on for all routes (see above).
- `authenticate` middleware: reads the cookie first, then the Bearer header, and sets `req.user`.
- `requireRole(...roles)` middleware.

```ts
router.get('/ops/board', authenticate, requireRole('admin_ops', 'super_admin'), controller);
```

Still to do (needs the `User` and `Session` models): the `/auth` routes, refresh token rotation
and reuse detection, account status checks, MFA for staff roles, and a pepper for the refresh token
hash (`REFRESH_TOKEN_PEPPER` in the updated docs).

---

## Database

- The Prisma client is generated into `src/generated/prisma` (not in Git). Import it from
  `src/config/db.ts`, not directly.
- Every change to `schema.prisma` needs a migration in the same PR. CI fails if a migration is
  missing.
- Create a migration: `npm run prisma:migrate -- --name add_users`.

---

## Testing

```bash
npm test
```

Tests live in `tests/`, in the same folders as `src/`. HTTP tests use Supertest. Test env values
are set in `vitest.config.ts`.

---

## Git workflow

- Branches: `main` (production) and `dev` (integration). Open PRs into `dev` or `main`.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), for example
  `feat(auth): add refresh route` or `fix(orders): stop double stock reserve`.

Git hooks (Husky):

| Hook         | What runs                                       |
| ------------ | ----------------------------------------------- |
| `pre-commit` | ESLint and Prettier on staged files only (fast) |
| `commit-msg` | commitlint (checks the message format)          |
| `pre-push`   | Lint, format check, typecheck and all tests     |

### Pull requests

Fill in the PR template. The **PR policy** check fails if these sections are empty:

- `## Issue`: number and title, for example `#12 - Add login page`
- `## What this PR does`
- `## Commits`: commit hashes (7+ characters) that are in this PR
- `## Tests`: numbers (run, passed, failed)
- `## Lint and build`: both results

### CI

CI runs on every push and PR to `main` and `dev`:

| Job          | What it checks                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------ |
| Quality      | Prisma schema, lint, format, typecheck, build                                                    |
| Tests        | Starts Postgres 16, applies migrations, checks for a missing migration, runs tests with coverage |
| Security     | `npm audit` (high and critical fail) and a gitleaks secret scan                                  |
| Docker image | Builds the image, starts it against Postgres, checks `/ready` and the non-root user              |

Dependabot opens weekly update PRs for npm, GitHub Actions and the Docker base image.

---

## Docker

The `Dockerfile` has these targets:

- `runtime` (default): small production image. Runs as the `node` user with only production
  dependencies. Has a health check on `/health`.
- `migrate`: one-off job that runs `prisma migrate deploy`. Run it before you start new app
  containers.

Build and run by hand:

```bash
docker build -t garage-backend .
```

```bash
docker build --target migrate -t garage-backend-migrate .
```

```bash
docker run --rm -e DATABASE_URL=postgresql://... garage-backend-migrate
```

```bash
docker run -p 3000:3000 -e DATABASE_URL=postgresql://... -e JWT_ACCESS_SECRET=... garage-backend
```

Run everything (Postgres, migrations and the API) with Compose. `JWT_ACCESS_SECRET` comes from
your `.env`:

```bash
docker compose --profile app up -d --build
```

Ports are bound to `127.0.0.1` only. The API container is read-only, drops all Linux
capabilities and cannot gain new privileges.

---

## Security notes

- Security headers from helmet with a strict Content Security Policy.
- CORS allows only the origins in `CORS_ORIGINS`, with cookies.
- Rate limits: 300 requests per 15 minutes per IP for the API. `authLimiter` (20 per minute) is
  ready for the sign-in routes. The store is in memory, so move it to a shared store before
  running more than one instance.
- JSON body limit is 16 KB. Uploads use signed URLs.
- CSRF double-submit check for cookie-authenticated requests.
- `X-Robots-Tag: noindex` on every response.
- Logs hide `Authorization`, `Cookie`, `Set-Cookie`, passwords and tokens.
- In production, unknown errors return `Internal server error` with no details.
- Set `TRUST_PROXY_HOPS` to the number of proxies in front of the app, or rate limits will see the
  proxy IP instead of the user IP.

---

## Notes on versions

- **Prisma stays on 7.10.1.** Prisma CLI 8 exists, but `@prisma/client` and
  `@prisma/adapter-pg` are still on 7.10.1, and the CLI and client must match. Dependabot
  updates all Prisma packages together.
- **TypeScript stays on 6.0.** typescript-eslint does not support TypeScript 7 yet.
- `package.json` has `overrides` for `effect` and `mysql2`. They are packages inside the Prisma
  CLI with known security issues. Remove the overrides when Prisma ships fixed versions.
- Node 22 reaches end of life in April 2027. Plan the move to Node 24 before then.

---

## License

Private. All rights reserved.
