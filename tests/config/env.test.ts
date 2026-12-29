import { parseEnv } from '../../src/config/env.js';

const base = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
  JWT_ACCESS_SECRET: 'x'.repeat(32),
};

describe('parseEnv', () => {
  it('applies safe defaults', () => {
    const env = parseEnv({ ...base });
    expect(env.PORT).toBe(3000);
    expect(env.JWT_ACCESS_EXPIRES_IN).toBe('15m');
    expect(env.CORS_ORIGINS).toEqual([]);
    expect(env.COOKIE_SECURE).toBe(false);
  });

  it('splits CORS_ORIGINS into a list', () => {
    const env = parseEnv({ ...base, CORS_ORIGINS: 'https://a.example, https://b.example' });
    expect(env.CORS_ORIGINS).toEqual(['https://a.example', 'https://b.example']);
  });

  it('turns secure cookies on by default in production', () => {
    expect(parseEnv({ ...base, NODE_ENV: 'production' }).COOKIE_SECURE).toBe(true);
  });

  it.each([
    ['a short JWT secret', { JWT_ACCESS_SECRET: 'short' }],
    ['a non-postgres DATABASE_URL', { DATABASE_URL: 'mysql://u:p@localhost/db' }],
    ['a "*" CORS origin', { CORS_ORIGINS: '*' }],
    ['insecure cookies in production', { NODE_ENV: 'production', COOKIE_SECURE: 'false' }],
    ['a bad token lifetime', { JWT_ACCESS_EXPIRES_IN: 'soon' }],
  ])('rejects %s', (_name, override) => {
    expect(() => parseEnv({ ...base, ...override })).toThrow(/Invalid environment variables/);
  });
});
