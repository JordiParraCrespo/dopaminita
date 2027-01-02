/**
 * The build's own tools. What breaks if these fail: the store rejects the
 * package as a corrupt archive; the dev reloader's handshake is refused and
 * nothing reloads; the id printed for the API is not the id Chrome assigns; a
 * version the store refused is marked as released.
 */
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { test } from 'node:test';
import { inflateRawSync } from 'node:zlib';
import { extensionId } from './keygen.mjs';
import { publish } from './publish.mjs';
import { acceptKey, textFrame } from './reload-server.mjs';
import { zip } from './zip.mjs';

/** Read an archive back through its central directory, the way an unzipper does. */
function unzip(buffer) {
  const end = buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const count = buffer.readUInt16LE(end + 10);
  let at = buffer.readUInt32LE(end + 16);
  const files = {};
  for (let i = 0; i < count; i += 1) {
    assert.equal(buffer.readUInt32LE(at), 0x02014b50);
    const method = buffer.readUInt16LE(at + 10);
    const size = buffer.readUInt32LE(at + 20);
    const nameLength = buffer.readUInt16LE(at + 28);
    const local = buffer.readUInt32LE(at + 42);
    const name = buffer.subarray(at + 46, at + 46 + nameLength).toString('utf8');
    const localNameLength = buffer.readUInt16LE(local + 26);
    const body = buffer.subarray(local + 30 + localNameLength, local + 30 + localNameLength + size);
    files[name] = (method === 8 ? inflateRawSync(body) : body).toString('utf8');
    at += 46 + nameLength;
  }
  return files;
}

test('zip: an archive reads back to the files that went in', () => {
  const files = [
    { name: 'manifest.json', data: Buffer.from('{"manifest_version":3}') },
    { name: 'assets/app.js', data: Buffer.from('console.log(1);\n'.repeat(200)) },
    { name: '_locales/es/messages.json', data: Buffer.from('{"ñ":"ü"}') },
  ];
  const read = unzip(zip(files));
  for (const { name, data } of files) assert.equal(read[name], data.toString('utf8'));
});

test('zip: the same files make the same bytes, in any order', () => {
  const a = { name: 'a.txt', data: Buffer.from('a') };
  const b = { name: 'b.txt', data: Buffer.from('b') };
  assert.deepEqual(zip([a, b]), zip([b, a]));
});

test('reload server: the handshake answer is the one RFC 6455 §1.3 gives', () => {
  assert.equal(acceptKey('dGhlIHNhbXBsZSBub25jZQ=='), 's3pPLMBiTxaQ9kYGzzhZRbK+xOo=');
});

test('reload server: a text frame is unmasked, final, with its length', () => {
  assert.deepEqual([...textFrame('reload')], [0x81, 6, ...Buffer.from('reload')]);
  const long = textFrame('x'.repeat(300));
  assert.equal(long[1], 126);
  assert.equal(long.readUInt16BE(2), 300);
});

test("keygen: the id is Chrome's — SHA-256 of the key, first 32 hex digits mapped onto a–p", () => {
  const { publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const der = publicKey.export({ type: 'spki', format: 'der' });
  const id = extensionId(der);
  assert.match(id, /^[a-p]{32}$/);
  const hex = createHash('sha256').update(der).digest('hex');
  assert.equal(id.charCodeAt(0) - 97, Number.parseInt(hex[0], 16));
});

const SETTINGS = {
  CWS_PUBLISHER_ID: 'publisher',
  CWS_EXTENSION_ID: 'item',
  CWS_CLIENT_ID: 'client',
  CWS_CLIENT_SECRET: 'secret',
  CWS_REFRESH_TOKEN: 'refresh',
};

/** The store, giving these answers in turn. */
function store(...answers) {
  const calls = [];
  const fetch = async (url, { method = 'GET', headers, body } = {}) => {
    calls.push({ call: `${method} ${url}`, headers, body });
    const { status = 200, ...json } = answers.shift();
    return new Response(JSON.stringify(json), { status });
  };
  return { calls, send: (env = SETTINGS) => publish('zip', { env, fetch, pause: 0 }) };
}
const ITEM = 'v2/publishers/publisher/items/item';
const HOST = 'https://chromewebstore.googleapis.com';

test('publish: signs in, uploads, and submits it for review', async () => {
  const { calls, send } = store(
    { access_token: 'token' },
    { uploadState: 'SUCCEEDED' },
    { state: 'PENDING_REVIEW' },
  );
  assert.equal(await send(), 'submitted: PENDING_REVIEW');
  assert.deepEqual(
    calls.map(({ call }) => call),
    [
      'POST https://oauth2.googleapis.com/token',
      `POST ${HOST}/upload/${ITEM}:upload`,
      `POST ${HOST}/${ITEM}:publish`,
    ],
  );
  assert.equal(calls[1].body, 'zip');
  assert.equal(calls[1].headers.authorization, 'Bearer token');
});

test('publish: waits for a slow upload, and passes on what the store warns about', async () => {
  const { send } = store(
    { access_token: 'token' },
    { uploadState: 'IN_PROGRESS' },
    { lastAsyncUploadState: 'IN_PROGRESS' },
    { lastAsyncUploadState: 'SUCCEEDED' },
    {
      state: 'PENDING_REVIEW',
      warningInfo: { warnings: [{ reason: 'HOSTS', description: 'asks for many sites' }] },
    },
  );
  assert.equal(await send(), 'submitted: PENDING_REVIEW\nwarning: HOSTS, asks for many sites');
});

test('publish: fails, and submits nothing, when the store does not take the package', async () => {
  const refused = store({ access_token: 'token' }, { uploadState: 'FAILED' });
  await assert.rejects(refused.send(), /upload: FAILED/);
  assert.equal(refused.calls.length, 2);

  const lost = store(
    { access_token: 'token' },
    { uploadState: 'IN_PROGRESS' },
    { lastAsyncUploadState: 'NOT_FOUND' },
  );
  await assert.rejects(lost.send(), /upload: NOT_FOUND/);

  const expired = store({ status: 400, error: 'invalid_grant' });
  await assert.rejects(expired.send(), /sign-in: 400 .*invalid_grant/);

  const turnedDown = store(
    { access_token: 'token' },
    { uploadState: 'SUCCEEDED' },
    { status: 400, error: { message: 'privacy policy is missing' } },
  );
  await assert.rejects(turnedDown.send(), /publish: 400 .*privacy policy/);
});

test('publish: names every setting that is missing before it calls anybody', async () => {
  const { calls, send } = store();
  await assert.rejects(
    send({ ...SETTINGS, CWS_CLIENT_ID: '', CWS_REFRESH_TOKEN: undefined }),
    /missing CWS_CLIENT_ID, CWS_REFRESH_TOKEN/,
  );
  assert.equal(calls.length, 0);
});
