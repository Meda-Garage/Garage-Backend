import { Router } from 'express';
import request from 'supertest';
import authenticate from '../../src/middlewares/auth.middleware.js';
import { signAccessToken } from '../../src/security/tokens.js';
import { buildTestApp } from '../helpers/testApp.js';

const router = Router();
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});
const app = buildTestApp(router);

const token = signAccessToken({ sub: 'user-1', sid: 'session-1', roles: ['merchant_owner'] });
const expectedUser = { id: 'user-1', sessionId: 'session-1', roles: ['merchant_owner'] };

describe('authenticate', () => {
  it('accepts the access token from the cookie (web)', async () => {
    const res = await request(app).get('/me').set('Cookie', `access_token=${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual(expectedUser);
  });

  it('accepts the access token from the Bearer header (mobile)', async () => {
    const res = await request(app).get('/me').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual(expectedUser);
  });

  it('returns 401 UNAUTHENTICATED without a token', async () => {
    const res = await request(app).get('/me');
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, errorCode: 'UNAUTHENTICATED' });
    expect(res.body.requestId).toEqual(expect.any(String));
  });

  it('returns 401 for a bad token', async () => {
    const res = await request(app).get('/me').set('Cookie', 'access_token=not-a-jwt');
    expect(res.status).toBe(401);
    expect(res.body.errorCode).toBe('UNAUTHENTICATED');
  });

  it('ignores other auth schemes', async () => {
    const res = await request(app).get('/me').set('Authorization', `Basic ${token}`);
    expect(res.status).toBe(401);
  });
});
