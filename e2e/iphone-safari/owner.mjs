/** TEMPORARY: the owner, while a guardian answers from the Safari of an iPhone. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const WEB = process.env.WEB_URL ?? 'http://localhost:3000';
const folder = process.argv[2];
const jar = new Map();

async function send(method, path, body, quiet = false) {
  const response = await fetch(WEB + path, {
    method,
    headers: {
      origin: WEB,
      cookie: [...jar].map(([name, value]) => `${name}=${value}`).join('; '),
      ...(body ? { 'content-type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  for (const line of response.headers.getSetCookie()) {
    const [pair] = line.split(';');
    jar.set(pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1));
  }
  const text = await response.text();
  if (!quiet) say(method, path, response.status, text.slice(0, 260));
  return text ? JSON.parse(text) : null;
}

const say = (...words) => console.log(new Date().toISOString().slice(11, 23), ...words);

async function until(name, look) {
  for (let second = 0; second < 1500; second++) {
    const found = await look();
    if (found) return found;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`There was no ${name}`);
}

const note = (name) =>
  until(name, () => {
    const path = `${folder}/${name}`;
    return existsSync(path) && readFileSync(path, 'utf8').trim();
  });

const password = 'Sup3rSecret!Pass';

// Somebody else, whose guardian reads Spanish.
await send('POST', '/api/auth/sign-up/email', {
  email: `ada-${Date.now().toString(36)}@e2e.dopaminita.test`,
  password,
  name: 'Ada User',
  firstName: 'Ada',
  lastName: 'User',
});
await send('POST', '/api/v1/blocks', { service: 'x', name: 'X' });
const enEspanol = await send('POST', '/api/v1/guardians', {
  name: 'Mamá',
  character: 'bruna',
  locale: 'es',
});
writeFileSync(`${folder}/invite-es`, enEspanol.url);
jar.clear();

const email = `owner-${Date.now().toString(36)}@e2e.dopaminita.test`;
await send('POST', '/api/auth/sign-up/email', {
  email,
  password,
  name: 'Alex User',
  firstName: 'Alex',
  lastName: 'User',
});
const x = await send('POST', '/api/v1/blocks', { service: 'x', name: 'X' });
await send('POST', '/api/v1/blocks', { service: 'instagram', name: 'Instagram' });
const invite = await send('POST', '/api/v1/guardians', {
  name: 'Mum',
  character: 'bruna',
  locale: 'en',
});
writeFileSync(`${folder}/owner`, `${email} ${password}`);
writeFileSync(`${folder}/invite`, invite.url);

await until('guardian who took the key', async () => {
  const lock = await send('GET', '/api/v1/lock', undefined, true);
  return lock?.guardians?.some((it) => it.joinedAt);
});
await send('POST', '/api/v1/lock/hand-over', {});
writeFileSync(`${folder}/handed-over`, 'yes');

for (let round = 1; ; round++) {
  const reason = await note(`ask-${round}`);
  const { guardians } = await send('GET', '/api/v1/lock', undefined, true);
  say('the guardians', JSON.stringify(guardians));
  const asked = await send('POST', '/api/v1/requests', {
    kind: 'open',
    source: 'web',
    blockIds: [x.id],
    minutes: 15,
    reason,
  });
  const pin = await note(`pin-${round}`);
  await send('POST', `/api/v1/requests/${asked.id}/open`, { pin });
  writeFileSync(`${folder}/opened-${round}`, 'yes');
  await note(`close-${round}`);
  await send('POST', `/api/v1/requests/${asked.id}/close`, {});
}
