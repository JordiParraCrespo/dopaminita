import { expect, openX, PIN, saysYes, test, waiting } from './fixtures';

/**
 * A site that is asleep, in Chrome. What breaks if these fail: the one thing
 * this extension is for.
 */

test('a blocked site is answered by Dopaminita, and every other by itself', async ({
  context,
  extension,
}) => {
  const tab = await context.newPage();
  await tab.goto('https://mobile.twitter.com/home?a=1#top');

  await expect(tab.getByRole('heading', { name: 'X is asleep' })).toBeVisible();
  // The whole address is kept, so that the PIN leads to where they were going.
  expect(tab.url()).toMatch(/asleep\.html#https:\/\/mobile\.twitter\.com\/home\?a=1/);
  expect(extension.worker.url()).toContain(new URL(tab.url()).host);

  await tab.goto('https://netflix.example/');
  await expect(tab.getByText('This is netflix.example')).toBeVisible();
});

test('a site that Chrome does not let Dopaminita in to is shut all the same', async ({
  context,
  extension,
}) => {
  const tab = await context.newPage();
  await expect(tab.goto('https://news.example/')).rejects.toThrow(/ERR_BLOCKED_BY_CLIENT/);

  const popup = await extension.open('popup.html');
  await expect(popup.getByText('On news.example you see an error instead of me.')).toBeVisible();
});

test('asking, a PIN from Mum, and the site: then asleep again', async ({
  api,
  context,
  extension,
}) => {
  const tab = await context.newPage();
  await tab.goto('https://x.com/home?a=1');
  await tab.getByRole('button', { name: 'Ask my guardians' }).click();
  await expect(tab.getByRole('heading', { name: 'Waiting for Mum' })).toBeVisible();

  api.lock.request = waiting({ answers: saysYes() });
  const pin = tab.getByLabel('Ask Mum for the PIN');
  await pin.fill('0000');
  await expect(tab.getByText('That is not it. 4 tries left.')).toBeVisible();
  await pin.fill(PIN);
  await expect(tab.getByText('This is x.com')).toBeVisible();
  expect(tab.url()).toBe('https://x.com/home?a=1');

  const popup = await extension.open('popup.html');
  await popup.getByRole('button', { name: 'Lock it now' }).click();
  await expect(tab.getByRole('heading', { name: 'X is asleep' })).toBeVisible();
  expect(api.calls).toEqual([
    'POST /devices',
    'POST /requests',
    'POST /requests/open',
    'POST /requests/open',
    'POST /requests/close',
  ]);
});

test('a tab goes back to sleep by itself when its time is over', async ({
  api,
  context,
  extension,
}) => {
  openX(api, 4000);
  await extension.look();
  const tab = await context.newPage();
  await tab.goto('https://x.com/home');
  await expect(tab.getByText('This is x.com')).toBeVisible();

  // No page of ours is open and nobody asks: an alarm of Chrome's does it.
  api.isDown = true;
  await expect(tab.getByText('X is asleep')).toBeVisible({ timeout: 10_000 });
});

test('a PIN typed on the phone opens the page that waits in Chrome', async ({
  api,
  context,
  extension,
}) => {
  api.lock.request = waiting({ source: 'iphone' });
  await extension.look();
  const tab = await context.newPage();
  await tab.goto('https://x.com/home');
  await expect(tab.getByRole('heading', { name: 'Waiting for Mum' })).toBeVisible();

  openX(api, 60_000);
  await expect(tab.getByText('This is x.com')).toBeVisible({ timeout: 15_000 });
});

test('neither signing out nor a second account opens anything', async ({
  api,
  context,
  extension,
}) => {
  const options = await extension.open('options.html');
  await options.getByRole('button', { name: 'Sign out' }).click();
  const tab = await context.newPage();
  await tab.goto('https://x.com/home');
  await expect(tab.getByText('Sign in to ask them for a PIN.')).toBeVisible();

  api.signedIn = true;
  api.lock = {
    ...api.lock,
    ownerId: '00000000-0000-4000-8000-000000000002',
    lock: { isOn: false, lockedAt: null, changesUntil: null },
    blocks: [],
  };
  await extension.look();
  await tab.goto('https://x.com/home');
  await expect(tab.getByText('This Chrome has other guardians')).toBeVisible();
});

test('deleting the account wakes up every site', async ({ api, context, extension }) => {
  const tab = await context.newPage();
  await tab.goto('https://x.com/home');
  await expect(tab.getByRole('heading', { name: 'X is asleep' })).toBeVisible();

  api.signedIn = false;
  api.leftAt = new Date().toISOString();
  await extension.look();
  await tab.getByRole('button', { name: 'Go to x.com' }).click({ timeout: 15_000 });
  await expect(tab.getByText('This is x.com')).toBeVisible();
});

test('the server being down opens nothing, and the page says so', async ({
  api,
  context,
  extension,
}) => {
  api.isDown = true;
  await extension.look();
  const tab = await context.newPage();
  await tab.goto('https://x.com/home');

  await expect(tab.getByRole('heading', { name: 'X is asleep' })).toBeVisible();
  await expect(tab.getByRole('alert')).toBeVisible({ timeout: 15_000 });
});
