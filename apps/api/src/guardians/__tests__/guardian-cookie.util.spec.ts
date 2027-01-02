import type { Request } from 'express';
import { describe, expect, it } from 'vitest';
import { browserLabel, readGuardianCookie } from '../infrastructure/guardian-cookie.util';

describe('browserLabel', () => {
  const safari = 'AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
  const chrome = 'AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0';

  // Every browser claims to be several others; the order of the checks is what this protects.
  it.each([
    [`Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${safari}`, 'Safari (iPhone)'],
    [
      `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) CriOS/150.0 ${safari}`,
      'Chrome (iPhone)',
    ],
    [`Mozilla/5.0 (Linux; Android 16; K) ${chrome} Mobile Safari/537.36`, 'Chrome (Android)'],
    [`Mozilla/5.0 (Linux; Android 16) SamsungBrowser/29.0 ${chrome}`, 'Samsung Internet (Android)'],
    [`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${chrome} Safari/537.36`, 'Chrome (Mac)'],
    [`Mozilla/5.0 (Windows NT 10.0; Win64) ${chrome} Safari/537.36 Edg/150.0`, 'Edge (Windows)'],
    ['Mozilla/5.0 (X11; Linux x86_64; rv:150.0) Gecko/20100101 Firefox/150.0', 'Firefox (Linux)'],
    ['curl/8.7.1', ''],
    [undefined, ''],
  ])('calls %s %j', (userAgent, label) => {
    expect(browserLabel(userAgent)).toBe(label);
  });
});

describe('readGuardianCookie', () => {
  const read = (cookie?: string) =>
    readGuardianCookie({ headers: { cookie } } as unknown as Request);

  it('finds its cookie among others, and nothing where there is none', () => {
    expect(read('a=1; dopaminita_guardian=token; b=2')).toBe('token');
    expect(read('not_dopaminita_guardian=token')).toBeNull();
    expect(read('dopaminita_guardian=')).toBeNull();
    expect(read('')).toBeNull();
    expect(read()).toBeNull();
  });
});
