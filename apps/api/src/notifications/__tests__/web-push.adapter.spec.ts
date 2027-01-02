import { createECDH, createPublicKey, randomBytes, verify } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebPushAdapter } from '../infrastructure/web-push.adapter';

const keys = {
  'push.publicKey':
    'BEW9pml7w00S844sdFvyJg9hKan9oeYrz6e8ovvgDrbZNu8wIyVUnJOS1KVGFdDGh2pbbvE98yFLKIEGPbMc8Lg',
  'push.privateKey': '6rDvYanb0BavX24l2kbxd3m6285buk-tqAt1QDqlDRk',
  'app.frontendUrl': 'https://dopaminita.example',
} as Record<string, string>;
const adapter = (config: Record<string, string> = keys) =>
  new WebPushAdapter({
    get: (key: string) => config[key],
    getOrThrow: (key: string) => config[key],
  } as unknown as ConfigService);

const browser = createECDH('prime256v1');
browser.generateKeys();
const target = {
  deviceId: 'browser',
  endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
  p256dh: browser.getPublicKey('base64url'),
  auth: randomBytes(16).toString('base64url'),
};
const note = { title: 'T', body: 'B', url: 'https://example.com', tag: 'request-1' };

describe('WebPushAdapter', () => {
  const answer = (status: number) =>
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status }));

  afterEach(() => vi.restoreAllMocks());

  it.each([
    [201, 'sent'],
    [200, 'sent'],
    [404, 'gone'],
    [410, 'gone'],
    [400, 'failed'],
    [413, 'failed'],
    [429, 'failed'],
    [503, 'failed'],
  ])('reads a %i as %s', async (status, outcome) => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    answer(status);
    expect(await adapter().send(target, note)).toBe(outcome);
  });

  it('calls a service that does not answer a failure, and logs no address', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('fetch failed'));
    expect(await adapter().send(target, note)).toBe('failed');
    answer(500);
    expect(await adapter().send(target, note)).toBe('failed');
    expect(JSON.stringify(warn.mock.calls)).not.toContain('/fcm/send/abc');
  });

  it('calls keys a browser made up a failure rather than falling over', async () => {
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    answer(201);
    expect(await adapter().send({ ...target, p256dh: 'AAAA' }, note)).toBe('failed');
  });

  it('signs for the service it sends to, in the name of this deployment', async () => {
    const fetch = answer(201);
    await adapter().send(target, note);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(target.endpoint);
    expect(init).toMatchObject({ method: 'POST', redirect: 'error' });
    const headers = new Headers(init?.headers);
    expect(headers.get('urgency')).toBe('high');
    expect(headers.get('topic')).toMatch(/^[\w-]{32}$/);
    const [, token, key] =
      /^vapid t=([^,]+), ?k=(.+)$/.exec(headers.get('authorization') ?? '') ?? [];
    expect(key).toBe(keys['push.publicKey']);
    const [head, claims, signature] = token.split('.');
    const point = Buffer.from(key, 'base64url');
    const jwk = {
      kty: 'EC',
      crv: 'P-256',
      x: point.subarray(1, 33).toString('base64url'),
      y: point.subarray(33).toString('base64url'),
    };
    const isSigned = verify(
      'sha256',
      Buffer.from(`${head}.${claims}`),
      { key: createPublicKey({ key: jwk, format: 'jwk' }), dsaEncoding: 'ieee-p1363' },
      Buffer.from(signature, 'base64url'),
    );
    expect(isSigned).toBe(true);
    expect(JSON.parse(Buffer.from(claims, 'base64url').toString())).toMatchObject({
      aud: 'https://fcm.googleapis.com',
      sub: 'https://dopaminita.example',
    });
  });

  it('sends nothing on a deployment without keys', async () => {
    const fetch = answer(201);
    expect(await adapter({}).send(target, note)).toBe('gone');
    expect(fetch).not.toHaveBeenCalled();
  });
});
