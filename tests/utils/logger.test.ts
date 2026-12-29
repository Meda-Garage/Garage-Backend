import { Writable } from 'node:stream';
import { pino } from 'pino';
import { REDACT_PATHS } from '../../src/utils/logger.js';

const capture = () => {
  const lines: string[] = [];
  const stream = new Writable({
    write(chunk, _enc, done) {
      lines.push(String(chunk));
      done();
    },
  });
  return { log: pino({ redact: { paths: REDACT_PATHS, censor: '[REDACTED]' } }, stream), lines };
};

describe('logger redaction', () => {
  it('hides auth headers and cookies', () => {
    const { log, lines } = capture();
    log.info({
      req: { headers: { authorization: 'Bearer secret-jwt', cookie: 'access_token=secret-jwt' } },
      res: { headers: { 'set-cookie': 'refresh_token=secret-refresh' } },
    });
    expect(lines.join('')).not.toContain('secret');
    expect(lines.join('')).toContain('[REDACTED]');
  });

  it('hides passwords and tokens in logged objects', () => {
    const { log, lines } = capture();
    log.info({ body: { phone: '+251900000000', password: 'hunter2', refreshToken: 'r-123' } });
    const out = lines.join('');
    expect(out).not.toContain('hunter2');
    expect(out).not.toContain('r-123');
  });
});
