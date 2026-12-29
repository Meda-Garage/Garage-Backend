import { Router } from 'express';
import request from 'supertest';
import ApiError from '../../src/utils/api-error.js';
import { buildTestApp } from '../helpers/testApp.js';

const router = Router();
router.get('/known', () => {
  throw new ApiError(409, 'OUT_OF_STOCK', 'Out of stock', [{ id: 1 }]);
});
router.get('/async', async () => {
  await Promise.resolve();
  throw new ApiError(404, 'NOT_FOUND', 'Shop not found');
});
router.get('/crash', () => {
  throw new Error('db password is hunter2');
});
router.post('/json', (req, res) => {
  res.json(req.body);
});
const app = buildTestApp(router);

describe('errorMiddleware', () => {
  it('returns the standard error envelope for ApiError', async () => {
    const res = await request(app).get('/known');
    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      statusCode: 409,
      success: false,
      message: 'Out of stock',
      errorCode: 'OUT_OF_STOCK',
      details: [{ id: 1 }],
      requestId: res.headers['x-request-id'],
    });
  });

  it('catches errors from async handlers (Express 5)', async () => {
    const res = await request(app).get('/async');
    expect(res.status).toBe(404);
    expect(res.body.errorCode).toBe('NOT_FOUND');
  });

  it('returns 500 INTERNAL_ERROR for unknown errors', async () => {
    const res = await request(app).get('/crash');
    expect(res.status).toBe(500);
    expect(res.body.errorCode).toBe('INTERNAL_ERROR');
    expect(res.body).not.toHaveProperty('stack');
  });

  it('returns 400 INVALID_JSON for a broken JSON body', async () => {
    const res = await request(app)
      .post('/json')
      .set('Content-Type', 'application/json')
      .send('{"a":');
    expect(res.status).toBe(400);
    expect(res.body.errorCode).toBe('INVALID_JSON');
  });
});
