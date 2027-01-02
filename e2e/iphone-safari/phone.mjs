/** TEMPORARY: what the walk of the real app cannot do from inside the iPhone. */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const WEB = process.env.WEB_URL ?? 'http://localhost:3000';
const [folder, phone] = process.argv.slice(2);
const say = (...words) => console.log(new Date().toISOString().slice(11, 23), ...words);
const rest = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function note(name) {
  for (;;) {
    const path = `${folder}/${name}`;
    if (existsSync(path)) return readFileSync(path, 'utf8').trim();
    await rest(500);
  }
}

// An account made from here, should the app's own form not make one.
note('no-account').then(async () => {
  const [email, password] = (await note('real-owner')).split(' ');
  const made = await fetch(`${WEB}/api/auth/sign-up/email`, {
    method: 'POST',
    headers: { origin: WEB, 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, name: 'Alex', firstName: 'Alex', lastName: 'User' }),
  });
  say('made an account', made.status);
  writeFileSync(`${folder}/real-account`, 'yes');
});

// The link that the app copied, as whoever pastes it gets it.
await note('copied');
let pasted = '';
try {
  pasted = execFileSync('xcrun', ['simctl', 'pbpaste', phone], { timeout: 20_000 }).toString();
} catch (error) {
  say('pbpaste', error.message);
}
say('the clipboard holds', JSON.stringify(pasted.slice(0, 200)));
if (/\/g\/join#/.test(pasted)) {
  writeFileSync(`${folder}/real-invite`, pasted.trim());
} else {
  // Another guardian, then, by the API and with the same account.
  const [email, password] = (await note('real-owner')).split(' ');
  const headers = { origin: WEB, 'content-type': 'application/json' };
  const signedIn = await fetch(`${WEB}/api/auth/sign-in/email`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ email, password }),
  });
  say('signed in', signedIn.status);
  const cookie = signedIn.headers.getSetCookie().map((line) => line.split(';')[0]);
  const invited = await fetch(`${WEB}/api/v1/guardians`, {
    method: 'POST',
    headers: { ...headers, cookie: cookie.join('; ') },
    body: JSON.stringify({ name: 'Leo', character: 'teo', locale: 'en' }),
  });
  const invite = await invited.json();
  say('invited', invited.status, JSON.stringify(invite));
  writeFileSync(`${folder}/real-invite`, invite.url);
}
