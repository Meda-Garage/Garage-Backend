import { Router } from 'express';
import request from 'supertest';
import { clearAuthCookies, setAuthCookies } from '../../src/utils/auth-cookies.js';
import { buildTestApp } from '../helpers/testApp.js';

const router = Router();
router.post('/login', (_req, res) => {
  const { csrfToken } = setAuthCookies(res, {
    accessToken: 'access-value',
    refreshToken: 'refresh-value',
    refreshExpiresAt: new Date(Date.now() + 86_400_000),
  });
  res.json({ csrfToken });
});
router.post('/logout', (_req, res) => {
  clearAuthCookies(res);
  res.status(204).end();
});
const app = buildTestApp(router);

const cookieHeaders = (res: request.Response): string[] => {
  const raw = res.headers['set-cookie'] as unknown;
  return Array.isArray(raw) ? (raw as string[]) : [];
};

describe('auth cookies', () => {
  it('sets httpOnly, SameSite=Strict cookies', async () => {
    const res = await request(app).post('/login');
    const [access, refresh] = cookieHeaders(res);

    expect(access).toMatch(/^access_token=access-value;/);
    expect(access).toContain('Max-Age=900'); // 15 minutes
    expect(access).toContain('Path=/;');
    expect(access).toContain('HttpOnly');
    expect(access).toContain('SameSite=Strict');

    expect(refresh).toMatch(/^refresh_token=refresh-value;/);
    expect(refresh).toContain('Path=/api/v1/auth');
    expect(refresh).toContain('HttpOnly');
    expect(refresh).toContain('SameSite=Strict');
  });

  it('sets a readable csrf cookie that matches the returned token', async () => {
    const res = await request(app).post('/login');
    const csrf = cookieHeaders(res)[2];

    expect(csrf).toMatch(new RegExp(`^csrf=${res.body.csrfToken};`));
    expect(res.body.csrfToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(csrf).not.toContain('HttpOnly');
    expect(csrf).toContain('SameSite=Strict');
    expect(csrf).toContain('Path=/;');
  });

  it('clears all three cookies on the same paths', async () => {
    const res = await request(app).post('/logout');
    const [access, refresh, csrf] = cookieHeaders(res);

    expect(csrf).toMatch(/^csrf=;.*Path=\/;.*Expires=Thu, 01 Jan 1970/);

    expect(access).toMatch(/^access_token=;.*Path=\/;.*Expires=Thu, 01 Jan 1970/);
    expect(refresh).toMatch(/^refresh_token=;.*Path=\/api\/v1\/auth;.*Expires=Thu, 01 Jan 1970/);
  });
});
