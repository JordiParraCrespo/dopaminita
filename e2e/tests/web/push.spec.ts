import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, expect, test } from '@playwright/test';
import { WEB_URL } from '../../playwright.config';
import { emailWasSent } from '../../support/mail';
import { provisionedUser } from '../../support/web';

/** TEMPORARY: a notification that goes through Google, as a guardian's does. */
test.skip(!process.env.REAL_PUSH);

test('a real notification', async () => {
  test.setTimeout(240_000);
  const { api } = await provisionedUser('owner');
  const post = async (path: string, data: object = {}) => {
    const response = await api.post(`/api/v1${path}`, { data });
    expect(response.ok(), `${path} ${response.status()}`).toBe(true);
    return response.status() === 204 ? {} : response.json();
  };
  const x = await post('/blocks', { service: 'x', name: 'X' });
  const mum = await post('/guardians', { name: 'Mum', character: 'bruna', locale: 'en' });

  // A private window gets no notifications, so this one has a profile.
  const context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'mum-')), {
    channel: 'chrome',
    headless: false,
    baseURL: WEB_URL,
  });
  try {
    await context.grantPermissions(['notifications'], { origin: new URL(WEB_URL).origin });
    const page = await context.newPage();
    page.on('console', (message) => console.log('CONSOLE', message.type(), message.text()));
    page.on('pageerror', (error) => console.log('PAGEERROR', error.message));
    await page.goto(mum.url);
    await page.getByRole('button', { name: 'I will hold the key' }).click();
    await expect(page).toHaveURL(/\/g\/[0-9a-f-]{36}$/);

    const started = Date.now();
    await page.getByRole('button', { name: 'Turn on notifications' }).click();
    await expect(page.getByRole('button', { name: 'Turn off here' })).toBeVisible({
      timeout: 60_000,
    });
    const endpoint = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration('/g/');
      return (await registration?.pushManager.getSubscription())?.endpoint ?? '';
    });
    console.log('SUBSCRIBED', Date.now() - started, 'ms at', new URL(endpoint).host);

    const shown = () =>
      page.evaluate(async () => {
        const registration = await navigator.serviceWorker.getRegistration('/g/');
        const notes = (await registration?.getNotifications()) ?? [];
        return notes.map(({ title, body, tag, data }) => ({ title, body, tag, data }));
      });
    const titles = async () => (await shown()).map(({ title }) => title);
    const ask = (reason: string) =>
      post('/requests', { kind: 'open', source: 'web', blockIds: [x.id], minutes: 30, reason });

    await post('/lock/hand-over');
    await expect.poll(titles, { timeout: 60_000 }).toContain('You hold Test’s key now');
    const asked = Date.now();
    const first = await ask('Leo sent me a recipe');
    await expect.poll(titles, { timeout: 60_000 }).toContain('Test wants to open X');
    console.log('NOTIFIED', Date.now() - asked, 'ms', JSON.stringify(await shown()));

    // The browser forgets on its own, and only the next note finds out.
    const address = `mum-${Date.now().toString(36)}@e2e.dopaminita.test`;
    await page.getByLabel('Your email').fill(address);
    await page.getByRole('button', { name: 'Write to me' }).click();
    await expect(page.getByText(`I write to ${address}`)).toBeVisible();
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration('/g/');
      await (await registration?.pushManager.getSubscription())?.unsubscribe();
    });
    // Google needs a moment to hear of it.
    await page.waitForTimeout(45_000);
    await post(`/requests/${first.id}/cancel`);
    const again = Date.now();
    await ask('And another one');
    await expect
      .poll(() => emailWasSent('GUARDIAN NOTE', address), { timeout: 120_000 })
      .toBe(true);
    console.log('WRITTEN TO INSTEAD', Date.now() - again, 'ms');
  } finally {
    await context.close();
  }
});
