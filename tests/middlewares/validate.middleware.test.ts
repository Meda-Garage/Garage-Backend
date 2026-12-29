import { Router } from 'express';
import request from 'supertest';
import { z } from 'zod';
import validate from '../../src/middlewares/validate.middleware.js';
import { buildTestApp } from '../helpers/testApp.js';

const listQuery = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().optional(),
});
const params = z.object({ id: z.uuid() });
const body = z.object({ name: z.string().min(1) });

const router = Router();
router.get('/items', validate({ query: listQuery }), (req, res) => {
  res.json({ query: req.validatedQuery, raw: req.query });
});
router.post('/items/:id', validate({ params, body }), (req, res) => {
  res.json({ params: req.params, body: req.body });
});
const app = buildTestApp(router);

describe('validate', () => {
  it('parses the query into req.validatedQuery (Express 5 safe)', async () => {
    const res = await request(app).get('/items?limit=5');
    expect(res.status).toBe(200);
    expect(res.body.query).toEqual({ limit: 5 });
    expect(res.body.raw).toEqual({ limit: '5' });
  });

  it('applies defaults', async () => {
    const res = await request(app).get('/items');
    expect(res.body.query).toEqual({ limit: 20 });
  });

  it('strips unknown body fields', async () => {
    const id = '7b0f0b5e-4a8a-4b55-9a39-3e3d6f7c1e11';
    const res = await request(app).post(`/items/${id}`).send({ name: 'Brake pad', admin: true });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ params: { id }, body: { name: 'Brake pad' } });
  });

  it('returns 400 VALIDATION_FAILED with every field problem', async () => {
    const res = await request(app).post('/items/not-a-uuid').send({ name: '' });
    expect(res.status).toBe(400);
    expect(res.body.errorCode).toBe('VALIDATION_FAILED');
    expect(res.body.details.map((d: { field: string }) => d.field)).toEqual([
      'params.id',
      'body.name',
    ]);
  });

  it('rejects a limit over 50', async () => {
    const res = await request(app).get('/items?limit=500');
    expect(res.status).toBe(400);
    expect(res.body.details[0].field).toBe('query.limit');
  });
});
