import { Router } from 'express';
import request from 'supertest';
import authenticate from '../../src/middlewares/auth.middleware.js';
import { requireRole } from '../../src/middlewares/role.middleware.js';
import { signAccessToken } from '../../src/security/tokens.js';
import { buildTestApp } from '../helpers/testApp.js';

const router = Router();
router.get('/admin', authenticate, requireRole('admin_ops', 'super_admin'), (_req, res) => {
  res.json({ ok: true });
});
router.get('/no-auth', requireRole('admin_ops'), (_req, res) => {
  res.json({ ok: true });
});
const app = buildTestApp(router);

const bearer = (roles: Parameters<typeof signAccessToken>[0]['roles']) =>
  `Bearer ${signAccessToken({ sub: 'u', sid: 's', roles })}`;

describe('requireRole', () => {
  it('allows a user with one of the roles', async () => {
    const res = await request(app)
      .get('/admin')
      .set('Authorization', bearer(['super_admin']));
    expect(res.status).toBe(200);
  });

  it('returns 403 FORBIDDEN for other roles', async () => {
    const res = await request(app)
      .get('/admin')
      .set('Authorization', bearer(['customer']));
    expect(res.status).toBe(403);
    expect(res.body.errorCode).toBe('FORBIDDEN');
  });

  it('returns 401 when used without authenticate', async () => {
    const res = await request(app).get('/no-auth');
    expect(res.status).toBe(401);
  });
});
