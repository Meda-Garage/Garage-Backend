import { Router } from 'express';
import request from 'supertest';
import { buildTestApp } from '../helpers/testApp.js';

const router = Router();
router.get('/id', (req, res) => {
  res.json({ id: req.id, clientRequestId: req.clientRequestId ?? null });
});
const app = buildTestApp(router);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

describe('requestId', () => {
  it('always makes its own UUID and returns it', async () => {
    const res = await request(app).get('/id');
    expect(res.headers['x-request-id']).toMatch(UUID);
    expect(res.body.id).toBe(res.headers['x-request-id']);
  });

  it('keeps a client UUID only as clientRequestId', async () => {
    const client = '3f2b8c1e-6d4a-4f7b-9c2d-1a5e8b7c6d40';
    const res = await request(app).get('/id').set('X-Request-Id', client);
    expect(res.headers['x-request-id']).not.toBe(client);
    expect(res.body.clientRequestId).toBe(client);
  });

  it('ignores a client id that is not a UUID', async () => {
    const res = await request(app).get('/id').set('X-Request-Id', 'bad id\twith<script>');
    expect(res.headers['x-request-id']).toMatch(UUID);
    expect(res.body.clientRequestId).toBeNull();
  });
});
