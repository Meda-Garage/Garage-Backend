import jwt from 'jsonwebtoken';
import {
  generateRefreshToken,
  hashToken,
  signAccessToken,
  verifyAccessToken,
} from '../../src/security/tokens.js';

const SECRET = 'test-access-secret-at-least-32-characters-long';
const claims = { sub: 'user-1', sid: 'session-1', roles: ['customer' as const] };
const opts = { subject: 'u', issuer: 'meda-garage-api', audience: 'meda-garage-apps' };

describe('access tokens', () => {
  it('signs and verifies a token', () => {
    expect(verifyAccessToken(signAccessToken(claims))).toEqual(claims);
  });

  it('sets the kid header for key rotation', () => {
    const decoded = jwt.decode(signAccessToken(claims), { complete: true });
    expect(decoded?.header).toMatchObject({ alg: 'HS256', kid: 'v1' });
  });

  it('expires after 15 minutes by default', () => {
    const decoded = jwt.decode(signAccessToken(claims)) as { iat: number; exp: number };
    expect(decoded.exp - decoded.iat).toBe(15 * 60);
  });

  it('rejects a token signed with another secret', () => {
    const forged = jwt.sign({ sid: 's', roles: [] }, 'another-secret-that-is-long-enough!!', opts);
    expect(() => verifyAccessToken(forged)).toThrow();
  });

  it('rejects an unsigned ("alg: none") token', () => {
    const unsigned = jwt.sign({ sid: 's', roles: ['super_admin'] }, '', {
      ...opts,
      algorithm: 'none',
    });
    expect(() => verifyAccessToken(unsigned)).toThrow();
  });

  it('rejects a token for another audience', () => {
    const token = jwt.sign({ sid: 's', roles: [] }, SECRET, { ...opts, audience: 'someone-else' });
    expect(() => verifyAccessToken(token)).toThrow();
  });

  it('rejects an expired token', () => {
    const token = jwt.sign({ sid: 's', roles: [] }, SECRET, { ...opts, expiresIn: -10 });
    expect(() => verifyAccessToken(token)).toThrow(/expired/);
  });

  it('rejects unknown roles', () => {
    const token = jwt.sign({ sid: 's', roles: ['god_mode'] }, SECRET, opts);
    expect(() => verifyAccessToken(token)).toThrow();
  });
});

describe('refresh tokens', () => {
  it('creates a random token and stores only its hash', () => {
    const now = new Date('2026-01-01T00:00:00Z');
    const a = generateRefreshToken(now);
    const b = generateRefreshToken(now);

    expect(a.token).not.toBe(b.token);
    expect(a.token).toMatch(/^[A-Za-z0-9_-]{43}$/); // 32 bytes, base64url
    expect(a.hash).toBe(hashToken(a.token));
    expect(a.hash).not.toContain(a.token);
    expect(a.expiresAt.toISOString()).toBe('2026-01-31T00:00:00.000Z'); // 30 days
  });

  it('hashes the same input the same way', () => {
    expect(hashToken('abc')).toBe(hashToken('abc'));
    expect(hashToken('abc')).toHaveLength(64);
  });
});
