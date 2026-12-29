import { Router } from 'express';
import request from 'supertest';
import { authLimiter } from '../../src/middlewares/rate-limit.middleware.js';
import { buildTestApp } from '../helpers/testApp.js';

const router = Router();
router.post('/login', authLimiter, (_req, res) => {
  res.status(204).end();
});
const app = buildTestApp(router);

describe('authLimiter', () => {
  it('allows 20 sign-in attempts per minute, then returns 429 RATE_LIMITED', async () => {
    for (let i = 0; i < 20; i++) {
      expect((await request(app).post('/login')).status).toBe(204);
    }
    const res = await request(app).post('/login');
    expect(res.status).toBe(429);
    expect(res.headers['retry-after']).toBeDefined();
    expect(res.body).toMatchObject({ success: false, errorCode: 'RATE_LIMITED' });
    expect(res.body.requestId).toBe(res.headers['x-request-id']);
  });
});
