import { Router } from 'express';
import request from 'supertest';
import csrfProtection from '../../src/middlewares/csrf.middleware.js';
import { buildTestApp } from '../helpers/testApp.js';

const router = Router();
router.use(csrfProtection);
router.get('/orders', (_req, res) => {
  res.json({ ok: true });
});
router.post('/orders', (_req, res) => {
  res.status(201).json({ ok: true });
});
const app = buildTestApp(router);

const CSRF = 'csrf-token-value-1234567890';

describe('csrfProtection', () => {
  it('lets safe methods through without a token', async () => {
    const res = await request(app).get('/orders').set('Cookie', 'access_token=jwt');
    expect(res.status).toBe(200);
  });

  it('blocks a cookie-authenticated POST without the header', async () => {
    const res = await request(app).post('/orders').set('Cookie', `access_token=jwt; csrf=${CSRF}`);
    expect(res.status).toBe(403);
    expect(res.body.errorCode).toBe('CSRF_FAILED');
  });

  it('blocks a POST when the header does not match the cookie', async () => {
    const res = await request(app)
      .post('/orders')
      .set('Cookie', `access_token=jwt; csrf=${CSRF}`)
      .set('X-CSRF-Token', 'something-else');
    expect(res.status).toBe(403);
  });

  it('also protects requests that only carry the refresh cookie', async () => {
    const res = await request(app).post('/orders').set('Cookie', 'refresh_token=r');
    expect(res.status).toBe(403);
  });

  it('allows a POST when the header matches the cookie', async () => {
    const res = await request(app)
      .post('/orders')
      .set('Cookie', `access_token=jwt; csrf=${CSRF}`)
      .set('X-CSRF-Token', CSRF);
    expect(res.status).toBe(201);
  });

  it('does not affect Bearer requests from mobile apps', async () => {
    const res = await request(app).post('/orders').set('Authorization', 'Bearer jwt');
    expect(res.status).toBe(201);
  });
});
