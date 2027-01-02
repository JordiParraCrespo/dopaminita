import { expect, type Page } from '@playwright/test';
import { askForX, ownerWith, readPin, takeTheKey } from '../../support/lock';
import { emailWasSent } from '../../support/mail';
import { phone, provisionedUser, slowLine, test } from '../../support/web';

/** The page of somebody who installed nothing and has no account. */

async function invitation(name = 'Mum', locale = 'en') {
  const { api, user } = await provisionedUser('owner');
  const response = await api.post('/api/v1/guardians', {
    data: { name, character: 'bruna', locale },
  });
  const { id, url } = await response.json();
  return { api, user, id, url };
}

test('an invitation gives the key to the first who takes it', async ({ browser }) => {
  const { url } = await invitation();
  await takeTheKey(browser, url);

  const second = await phone(browser);
  await second.goto(url);
  await expect(second.getByText('This link no longer works')).toBeVisible();
});

test('whoever takes the key on a slow line is not told that their link is wrong', async ({
  browser,
}) => {
  const { url } = await invitation();
  const page = await phone(browser);
  await page.goto(url);
  const take = page.getByRole('button', { name: 'I will hold the key' });
  await expect(take).toBeVisible();

  const arrives = await slowLine(page);
  await take.click();
  await expect(page).toHaveURL(/\/g\/[0-9a-f-]{36}$/);

  // The next page is on its way: the one they read is still theirs, and done.
  await expect(take).toBeDisabled();
  arrives();
  await expect(page.getByRole('heading', { name: /^You will hold/ })).toBeVisible();
});

test('a yes whose answer gets lost on its way can be said again', async ({ browser }) => {
  const { url } = await invitation();
  const page = await phone(browser);
  await page.goto(url);
  await page.route(
    '**/invites/accept',
    async (route) => {
      const body = route.request().postData();
      const headers = { 'content-type': 'application/json' };
      const { ok } = await fetch(route.request().url(), { method: 'POST', headers, body });
      expect(ok).toBe(true);
      await route.abort();
    },
    { times: 1 },
  );
  const take = page.getByRole('button', { name: 'I will hold the key' });
  await take.click();
  await expect(page.getByRole('alert')).toContainText('Could not reach the server');

  await take.click();
  await expect(page.getByRole('heading', { name: /^You will hold/ })).toBeVisible();
});

test('a phone that was never here fetches no script twice', async ({ browser }) => {
  const { url } = await invitation();
  const page = await phone(browser);
  const fetched: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script') fetched.push(new URL(request.url()).pathname);
  });
  await page.goto(url);
  await expect(page.getByRole('button', { name: 'I will hold the key' })).toBeVisible();
  await page.waitForLoadState('networkidle');

  expect(fetched).not.toEqual([]);
  expect(fetched.filter((path, place) => fetched.indexOf(path) !== place)).toEqual([]);
});

test('a link that was cut short says so, and so does one that nobody made', async ({ browser }) => {
  const { url } = await invitation();
  for (const [link, said] of [
    ['/g/join', 'This link is not complete'],
    [url.slice(0, -8), 'This link is not complete'],
    [`${url.slice(0, -8)}AAAAAAAA`, 'This link no longer works'],
  ]) {
    const page = await phone(browser);
    await page.goto(link);
    await expect(page.getByText(said)).toBeVisible();

    // The whole one, pasted where the wrong one was.
    await page.goto(url);
    await expect(page.getByRole('button', { name: 'I will hold the key' })).toBeVisible();
  }
});

test('nobody guards themselves', async ({ browser }) => {
  const { api, url } = await invitation();
  const context = await browser.newContext({ storageState: await api.storageState() });
  const page = await context.newPage();
  await page.goto(url);
  await page.getByRole('button', { name: 'I will hold the key' }).click();
  await expect(page.getByText('Nobody can be their own guardian')).toBeVisible();

  // The link is still good for whoever it was meant for.
  await takeTheKey(browser, url);
});

test('the page is closed to a browser that holds no key', async ({ browser }) => {
  const { url, id } = await invitation();
  await takeTheKey(browser, url);

  const stranger = await phone(browser);
  await stranger.goto(`/g/${id}`);
  await expect(stranger.getByText('This browser does not know you yet')).toBeVisible();
});

test('it speaks the language of their phone, and another if they want', async ({ browser }) => {
  const { url } = await invitation('Mamá', 'en');
  const mum = await takeTheKey(browser, url, 'es-ES');
  await expect(mum.getByText('Tendrás la llave de Test')).toBeVisible();

  await mum.getByRole('button', { name: 'English' }).click();
  await expect(mum.getByText('You will hold Test’s key')).toBeVisible();
  await mum.reload();
  await expect(mum.getByText('You will hold Test’s key')).toBeVisible();
});

test('somebody without notifications can have an email instead', async ({ browser }) => {
  const { page, guardians } = await ownerWith(browser);
  const [mum] = guardians;
  const address = `mum-${Date.now().toString(36)}@e2e.dopaminita.test`;
  await mum.reload();
  await mum.getByLabel('Your email').fill(address);
  await mum.getByRole('button', { name: 'Write to me' }).click();
  await expect(mum.getByText(`I write to ${address}`)).toBeVisible();

  await askForX(page, 'Somebody sent me a meme');
  await expect.poll(() => emailWasSent('GUARDIAN NOTE', address), { timeout: 15_000 }).toBe(true);
});

/** The page goes to the back and comes to the front again, as when somebody looks at something else. */
async function comesBack(page: Page) {
  for (const state of ['hidden', 'visible']) {
    await page.evaluate((now) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => now });
      document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
    }, state);
  }
}

test('who comes back to the page sees what was asked, whatever hangs since before', async ({
  browser,
}) => {
  const { page, guardians } = await ownerWith(browser);
  const [mum] = guardians;
  await mum.reload();
  await expect(mum.getByText('All quiet')).toBeVisible();

  // Safari can leave a request without an answer when a page goes or comes back.
  const lost = new Promise<void>((isLost) => {
    void mum.route(/\/api\/v1\/guardian\/[0-9a-f-]{36}$/, () => isLost(), { times: 1 });
  });
  await comesBack(mum);
  await lost;

  await askForX(page);
  await comesBack(mum);
  await expect(mum.getByRole('button', { name: 'Give a PIN' })).toBeVisible();
});

test('the copy on the Home Screen comes up with the key', async ({ browser }) => {
  const { page, guardians } = await ownerWith(browser);
  const [mum] = guardians;
  const [id] = new URL(mum.url()).pathname.split('/').slice(-1);
  const manifest = await mum.request.get(`/api/v1/guardian/${id}/manifest.webmanifest`);
  const { start_url: start } = await manifest.json();

  // An iPhone gives the copy a storage of its own, with nothing in it.
  const copy = await phone(browser);
  await copy.goto(start);
  await expect(copy.getByRole('heading', { name: /^You hold/ })).toBeVisible();
  await askForX(page);
  expect(await readPin(copy)).toMatch(/^\d{4}$/);
});

test('the browser can read the manifest that the page made', async ({ browser, browserName }) => {
  test.skip(browserName !== 'chromium', 'No other browser says what it read');
  const { guardians } = await ownerWith(browser);
  const [mum] = guardians;
  await expect(mum.locator('link[rel="manifest"]')).toBeAttached();

  const devtools = await mum.context().newCDPSession(mum);
  const { errors, data = '{}' } = await devtools.send('Page.getAppManifest');
  expect(errors).toEqual([]);
  const { name, start_url: start, icons } = JSON.parse(data);
  expect(name).toMatch(/’s key$/);
  expect(start).toContain(`${mum.url()}?from=`);
  const { src } = icons[0];
  expect((await mum.request.get(src)).headers()['content-type']).toBe('image/png');
});

test('a yes without a network says so, and counts once it is back', async ({ browser }) => {
  const { page, guardians } = await ownerWith(browser);
  const [mum] = guardians;
  await askForX(page);
  await mum.reload();
  const yes = mum.getByRole('button', { name: 'Give a PIN' });
  await expect(yes).toBeVisible();

  await mum.context().setOffline(true);
  await yes.click();
  await expect(mum.getByRole('alert')).toContainText('Could not reach the server');

  await mum.context().setOffline(false);
  await yes.click();
  await expect(mum.getByRole('status', { name: /^\d \d \d \d$/ })).toBeVisible();
});

test('a key that is given back opens nothing, and the owner is told', async ({ browser }) => {
  const { page, guardians } = await ownerWith(browser, ['Mum', 'Leo']);
  const [, leo] = guardians;
  await leo.reload();
  await leo.getByRole('button', { name: 'Give it back' }).click();
  await leo.getByRole('dialog').getByRole('button', { name: 'Give it back' }).click();
  await expect(leo.getByText('You gave the key back')).toBeVisible();

  await leo.reload();
  await expect(leo.getByText('This browser does not know you yet')).toBeVisible();
  await page.goto('/guardians');
  await expect(page.getByText('Mum')).toBeVisible();
  await expect(page.getByText('Leo')).toHaveCount(0);
});
