import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

/** "a, b ,c" -> ["a", "b", "c"] */
const commaList = z
  .string()
  .default('')
  .transform((value) =>
    value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
  );

const booleanString = z
  .enum(['true', 'false'])
  .optional()
  .transform((value) => (value === undefined ? undefined : value === 'true'));

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).optional(),

    // Number of reverse proxies in front of the app (load balancer, ingress).
    // Needed so req.ip and the rate limiter see the real client IP.
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),

    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),

    // Access token: short-lived JWT (15 minutes, docs/05-api-spec.md 5.1.1).
    JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
    JWT_ACCESS_EXPIRES_IN: z
      .string()
      .regex(/^\d+[smhd]$/, 'Use a number and a unit, e.g. 15m')
      .default('15m'),
    JWT_ISSUER: z.string().default('meda-garage-api'),
    JWT_AUDIENCE: z.string().default('meda-garage-apps'),
    // Sent as the `kid` header so keys can be rotated later.
    JWT_KEY_ID: z.string().min(1).default('v1'),

    // Refresh token: opaque random value, only its hash is stored.
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),

    // Web dashboards that may call the API with cookies. Exact origins, never "*".
    CORS_ORIGINS: commaList,

    // Cookies. Secure defaults to true in production.
    COOKIE_SECURE: booleanString,
    COOKIE_DOMAIN: z.string().optional(),
  })
  .transform((env) => ({
    ...env,
    LOG_LEVEL:
      env.LOG_LEVEL ??
      (env.NODE_ENV === 'production' ? 'info' : env.NODE_ENV === 'test' ? 'silent' : 'debug'),
    COOKIE_SECURE: env.COOKIE_SECURE ?? env.NODE_ENV === 'production',
  }))
  .superRefine((env, ctx) => {
    if (env.CORS_ORIGINS.includes('*')) {
      ctx.addIssue({
        code: 'custom',
        path: ['CORS_ORIGINS'],
        message: 'Use exact origins, not "*"',
      });
    }
    if (env.NODE_ENV === 'production' && !env.COOKIE_SECURE) {
      ctx.addIssue({
        code: 'custom',
        path: ['COOKIE_SECURE'],
        message: 'Must be true in production',
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

export const parseEnv = (source: NodeJS.ProcessEnv): Env => {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    // The logger is not ready yet (it needs env), so fail with a readable error.
    throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
  }
  return parsed.data;
};

export const env = parseEnv(process.env);
