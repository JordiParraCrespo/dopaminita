import { afterEach, expect, it, vi } from 'vitest';
import { iso, OWNER } from '@/runtime/__tests__/lock.fixtures';
import { hasLeft } from '../api';

/**
 * Whether an account was deleted, which opens every site without a PIN. What
 * breaks if these fail: a hotel's login page is taken for a yes.
 */
afterEach(() => vi.unstubAllGlobals());

const answers = (body: string, { status = 200, type = 'application/json' } = {}) =>
  vi.fn(async () => new Response(body, { status, headers: { 'content-type': type } }));

it('is so when the server gives the date', async () => {
  const fetch = answers(JSON.stringify({ leftAt: iso(-1) }));
  vi.stubGlobal('fetch', fetch);
  expect(await hasLeft(OWNER)).toBe(true);
  const [[request]] = fetch.mock.calls as unknown as [[Request]];
  expect(request.url).toBe(`http://localhost:3001/api/v1/farewells/${OWNER}`);
});

it.each([
  ['it is still there', answers(JSON.stringify({ leftAt: null }))],
  ['the server is older than this', answers('{"code":"GEN_404"}', { status: 404 })],
  ['the server fails', answers(JSON.stringify({ leftAt: iso(-1) }), { status: 500 })],
  ['somebody else answers', answers('<h1>Welcome to the hotel</h1>', { type: 'text/html' })],
  ['the answer makes no sense', answers(JSON.stringify({ leftAt: 'soon' }))],
  ['there is no network', vi.fn(async () => Promise.reject(new TypeError('Failed to fetch')))],
])('is not so when %s', async (_, fetch) => {
  vi.stubGlobal('fetch', fetch);
  expect(await hasLeft(OWNER)).toBe(false);
});
