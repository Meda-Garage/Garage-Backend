import request from 'supertest';

vi.mock('../src/config/db.js', () => ({ prisma: { $queryRaw: vi.fn() } }));

const { default: app } = await import('../src/app.js');

describe('app', () => {
  it('returns 404 NOT_FOUND in the standard envelope', async () => {
    const res = await request(app).get('/api/v1/nope');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({
      statusCode: 404,
      success: false,
      errorCode: 'NOT_FOUND',
      details: [],
    });
    expect(res.body.requestId).toBe(res.headers['x-request-id']);
  });

  it('sets security headers and hides the framework', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['strict-transport-security']).toBeDefined();
    expect(res.headers['content-security-policy']).toContain("default-src 'none'");
    expect(res.headers['x-robots-tag']).toBe('noindex');
  });

  it('allows CORS with cookies for a configured origin', async () => {
    const res = await request(app)
      .options('/api/v1/anything')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers['access-control-allow-headers']).toContain('X-CSRF-Token');
  });

  it('does not allow CORS for an unknown origin', async () => {
    const res = await request(app).get('/health').set('Origin', 'https://evil.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('rejects JSON bodies over 16 KB with 413', async () => {
    const res = await request(app)
      .post('/api/v1/anything')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ big: 'x'.repeat(16 * 1024) }));
    expect(res.status).toBe(413);
    expect(res.body.errorCode).toBe('PAYLOAD_TOO_LARGE');
  });

  it('adds rate-limit headers to API responses', async () => {
    const res = await request(app).get('/api/v1/nope');
    expect(res.headers['ratelimit-policy']).toBeDefined();
  });
});
