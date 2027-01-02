#!/usr/bin/env node
/**
 * Uploads a package to the extension's Chrome Web Store item and submits it
 * for review (Web Store API v2):
 *
 *   node scripts/publish.mjs release/dopaminita-extension-<version>.zip
 *
 * Once Google approves it, Chrome updates every install on its own. Who can
 * find it stays as its listing says. The API cannot create an item, so the
 * first version is uploaded by hand (README.md, "Publishing").
 *
 * Which item, and an OAuth grant for the publisher's account (scope
 * `https://www.googleapis.com/auth/chromewebstore`), come from the environment.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const API = 'https://chromewebstore.googleapis.com';
const SETTINGS = [
  'CWS_PUBLISHER_ID',
  'CWS_EXTENSION_ID',
  'CWS_CLIENT_ID',
  'CWS_CLIENT_SECRET',
  'CWS_REFRESH_TOKEN',
];
const TRIES = 60;
const PAUSE = 5_000;

async function answerOf(what, response) {
  const text = await response.text();
  if (!response.ok) throw new Error(`${what}: ${response.status} ${text}`);
  return text ? JSON.parse(text) : {};
}

export async function publish(archive, { env, fetch = globalThis.fetch, pause = PAUSE }) {
  const missing = SETTINGS.filter((name) => !env[name]);
  if (missing.length > 0) throw new Error(`missing ${missing.join(', ')}`);

  const { access_token: token } = await answerOf(
    'sign-in',
    await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({
        client_id: env.CWS_CLIENT_ID,
        client_secret: env.CWS_CLIENT_SECRET,
        refresh_token: env.CWS_REFRESH_TOKEN,
        grant_type: 'refresh_token',
      }),
    }),
  );
  const headers = { authorization: `Bearer ${token}` };
  const item = `v2/publishers/${env.CWS_PUBLISHER_ID}/items/${env.CWS_EXTENSION_ID}`;

  let { uploadState } = await answerOf(
    'upload',
    await fetch(`${API}/upload/${item}:upload`, { method: 'POST', headers, body: archive }),
  );
  for (let tries = 0; uploadState === 'IN_PROGRESS' && tries < TRIES; tries += 1) {
    await new Promise((resolve) => setTimeout(resolve, pause));
    const status = await answerOf('status', await fetch(`${API}/${item}:fetchStatus`, { headers }));
    uploadState = status.lastAsyncUploadState;
  }
  if (uploadState !== 'SUCCEEDED') throw new Error(`upload: ${uploadState}`);

  const { state, warningInfo } = await answerOf(
    'publish',
    await fetch(`${API}/${item}:publish`, {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({ publishType: 'DEFAULT_PUBLISH' }),
    }),
  );
  const warnings = (warningInfo?.warnings ?? []).map(
    ({ reason, description }) => `warning: ${reason}, ${description}`,
  );
  return [`submitted: ${state}`, ...warnings].join('\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [, , path] = process.argv;
  try {
    if (!path) throw new Error('which package? release/dopaminita-extension-<version>.zip');
    console.log(await publish(readFileSync(path), { env: process.env }));
  } catch (error) {
    console.error(`publish: ${error.message}`);
    process.exitCode = 1;
  }
}
