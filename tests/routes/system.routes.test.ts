import request from 'supertest';

const queryRaw = vi.fn();
vi.mock('../../src/config/db.js', () => ({ prisma: { $queryRaw: queryRaw } }));

const { default: app } = await import('../../src/app.js');

describe('health routes', () => {
  it('GET /health is always OK and does not touch the database', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: { status: 'ok' } });
    expect(queryRaw).not.toHaveBeenCalled();
  });

  it('GET /ready is OK when the database answers', async () => {
    queryRaw.mockResolvedValueOnce([{ '?column?': 1 }]);
    const res = await request(app).get('/ready');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ status: 'ready', database: 'up' });
  });

  it('GET /ready returns 503 when the database is down', async () => {
    queryRaw.mockRejectedValueOnce(new Error('connection refused'));
    const res = await request(app).get('/ready');
    expect(res.status).toBe(503);
    expect(res.headers['retry-after']).toBe('10');
    expect(res.body.errorCode).toBe('SERVICE_UNAVAILABLE');
  });

  it('health routes live at the root only, outside /api/v1', async () => {
    expect((await request(app).get('/api/v1/health')).status).toBe(404);
  });
});
