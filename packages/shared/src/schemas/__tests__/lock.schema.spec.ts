import { describe, expect, it } from 'vitest';
import { SERVICES } from '../../constants/lock';
import { toDomainName } from '../domain-name';
import { pushSubscriptionSchema } from '../guardian.schema';
import { createBlockSchema, createRequestSchema, openRequestSchema } from '../lock.schema';

const id = '3f0f3c0e-4c52-4b5e-9a4e-0e0a3f2a7b11';

describe('toDomainName', () => {
  it.each([
    ['x.com', 'x.com'],
    ['  https://www.YouTube.com/watch?v=1#t ', 'youtube.com'],
    ['news.ycombinator.com/newest', 'news.ycombinator.com'],
    ['http://elpais.com:8080', 'elpais.com'],
    ['elmundo.es.', 'elmundo.es'],
    ['https://user:pass@marca.com/x', 'marca.com'],
    ['niño.es', 'xn--nio-8ma.es'],
  ])('reads the site in %s', (typed, domain) => {
    expect(toDomainName(typed)).toBe(domain);
  });

  it.each([
    '',
    '   ',
    'twitter',
    'two words.com',
    '127.0.0.1',
    '[::1]',
    'localhost',
    'a..b',
    '-x.com',
    'https://',
    'x.123',
  ])('refuses %j, which would block nothing', (typed) => {
    expect(toDomainName(typed)).toBeNull();
  });

  it('reads every site of every service as itself', () => {
    for (const service of Object.values(SERVICES)) {
      for (const domain of service.domains) expect(toDomainName(domain)).toBe(domain);
    }
  });
});

describe('createBlockSchema', () => {
  it('keeps each site once, as its bare name', () => {
    const block = createBlockSchema.parse({
      name: ' News ',
      service: 'custom',
      domains: ['https://www.elpais.com/', 'elpais.com', 'marca.com'],
    });
    expect(block).toEqual({
      name: 'News',
      service: 'custom',
      domains: ['elpais.com', 'marca.com'],
    });
  });

  it('refuses a name of only spaces, an unknown service and a site that is not one', () => {
    expect(createBlockSchema.safeParse({ name: '  ', service: 'x' }).success).toBe(false);
    expect(createBlockSchema.safeParse({ name: 'A', service: 'myspace' }).success).toBe(false);
    expect(
      createBlockSchema.safeParse({ name: 'A', service: 'custom', domains: ['nope'] }).success,
    ).toBe(false);
  });
});

describe('createRequestSchema', () => {
  it('needs something to open, and nothing to change the rules', () => {
    expect(createRequestSchema.safeParse({ kind: 'open', source: 'web' }).success).toBe(false);
    expect(createRequestSchema.parse({ kind: 'change', source: 'web' })).toEqual({
      kind: 'change',
      blockIds: [],
      minutes: 15,
      reason: '',
      source: 'web',
    });
  });

  it('only opens for one of the times on offer', () => {
    const request = { kind: 'open', blockIds: [id], source: 'chrome' };
    expect(createRequestSchema.safeParse({ ...request, minutes: 60 }).success).toBe(true);
    expect(createRequestSchema.safeParse({ ...request, minutes: 61 }).success).toBe(false);
    expect(createRequestSchema.safeParse({ ...request, minutes: 0 }).success).toBe(false);
  });
});

describe('openRequestSchema', () => {
  it('takes a PIN of the right length, or none', () => {
    expect(openRequestSchema.safeParse({}).success).toBe(true);
    expect(openRequestSchema.safeParse({ pin: '0427' }).success).toBe(true);
    for (const pin of ['', '427', '04270', 'abcd', '04 27']) {
      expect(openRequestSchema.safeParse({ pin }).success).toBe(false);
    }
  });
});

describe('pushSubscriptionSchema', () => {
  const at = (endpoint: string) =>
    pushSubscriptionSchema.safeParse({
      endpoint,
      keys: { p256dh: 'p'.repeat(87), auth: 'a'.repeat(22) },
    }).success;

  it.each([
    'https://fcm.googleapis.com/fcm/send/abc:def',
    'https://jmt17.google.com/fcm/send/abc',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://web.push.apple.com/abc',
    'https://wns2-par02p.notify.windows.com/w/?token=abc',
  ])('takes what the browsers give: %s', (endpoint) => {
    expect(at(endpoint)).toBe(true);
  });

  // The server posts to this address, so it may not be one of the server's neighbours.
  it.each([
    'http://fcm.googleapis.com/fcm/send/abc',
    'https://localhost/fcm/send/abc',
    'https://169.254.169.254/latest/meta-data',
    'https://fcm.googleapis.com.evil.example/abc',
    'https://evil-push.apple.com.example/abc',
    'https://fcm.googleapis.com:8443/abc',
    'https://user@internal.example/fcm.googleapis.com',
    'not a url',
    '',
  ])('refuses anywhere else: %s', (endpoint) => {
    expect(at(endpoint)).toBe(false);
  });
});
