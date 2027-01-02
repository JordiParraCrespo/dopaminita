import { devices, expect, type Page, test } from '@playwright/test';
import { LANDING_URL, WEB_URL } from '../../playwright.config';
import { pinField, readPin } from '../../support/lock';
import { provisionedUser } from '../../support/web';

/** TEMPORARY: what a guardian and an owner see on an iPhone, to be looked at. */
const { defaultBrowserType: _, ...iphone } = devices['iPhone 15'];

test.skip(process.env.E2E_BROWSER !== 'webkit');

for (const colorScheme of ['dark', 'light'] as const) {
  test.describe(colorScheme, () => {
    const shoot = async (page: Page, name: string, fullPage = true) => {
      await page.waitForTimeout(900);
      await page.screenshot({
        path: `looks/${colorScheme}-${name}.jpg`,
        type: 'jpeg',
        quality: 72,
        scale: 'css',
        fullPage,
      });
    };

    test('the product', async ({ browser }) => {
      test.setTimeout(150_000);
      const { api } = await provisionedUser('owner');
      const on = async (more: object = {}) => {
        const context = await browser.newContext({
          ...iphone,
          colorScheme,
          baseURL: WEB_URL,
          ...more,
        });
        const page = await context.newPage();
        page.on('pageerror', (error) => console.log('PAGEERROR', error.message));
        page.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
        return page;
      };
      const stranger = await on();
      await stranger.goto('/login');
      await shoot(stranger, 'login');
      await stranger.goto('/register');
      await shoot(stranger, 'register');
      await stranger.goto('/g/join#nothing');
      await shoot(stranger, 'link-cut-short');

      const owner = await on({ storageState: await api.storageState() });
      await owner.goto('/home');
      await shoot(owner, 'owner-0-new');
      const post = async (path: string, data: object = {}) => {
        const response = await api.post(`/api/v1${path}`, { data });
        expect(response.ok(), path).toBe(true);
        return response.status() === 204 ? {} : response.json();
      };
      await post('/blocks', { service: 'x', name: 'X' });
      await post('/blocks', { service: 'instagram', name: 'Instagram' });
      const { url } = await post('/guardians', { name: 'Mum', character: 'bruna', locale: 'en' });
      await owner.reload();
      await shoot(owner, 'owner-1-invited');

      const mum = await on();
      await mum.goto(url);
      await shoot(mum, 'guardian-0-join');
      await mum.getByRole('button', { name: 'I will hold the key' }).click();
      await expect(mum).toHaveURL(/\/g\/[0-9a-f-]{36}$/);
      await shoot(mum, 'guardian-1-taken');
      await post('/lock/hand-over');
      await owner.reload();
      await shoot(owner, 'owner-2-guarding');

      await owner.getByRole('button', { name: 'Ask to open something' }).click();
      await owner.getByRole('button', { name: 'X', exact: true }).click();
      await owner.getByLabel('Why do you want it?').fill('Leo sent me a recipe');
      await shoot(owner, 'owner-3-asking');
      await owner.getByRole('button', { name: 'Ask my guardians' }).click();
      await expect(owner.getByRole('button', { name: 'Never mind' })).toBeVisible();
      await shoot(owner, 'owner-4-waiting');
      await mum.reload();
      await shoot(mum, 'guardian-2-asked');
      const pin = await readPin(mum);
      await shoot(mum, 'guardian-3-pin');
      await pinField(owner).first().waitFor();
      await shoot(owner, 'owner-5-pin');
      await pinField(owner).fill(pin);
      await expect(owner.getByText('X is open', { exact: true })).toBeVisible();
      await shoot(owner, 'owner-6-open');
      await mum.reload();
      await shoot(mum, 'guardian-4-opened');
      await mum.getByRole('button', { name: 'Give it back' }).click();
      await shoot(mum, 'guardian-5-give-back', false);

      for (const path of ['apps', 'guardians', 'settings']) {
        await owner.goto(`/${path}`);
        await shoot(owner, `owner-7-${path}`);
      }
      await owner.goto('/apps');
      await owner.getByRole('button', { name: 'Options for X' }).click();
      await shoot(owner, 'owner-8-menu', false);
    });

    test('the landing page', async ({ browser }) => {
      const context = await browser.newContext({ ...iphone, colorScheme, baseURL: LANDING_URL });
      const page = await context.newPage();
      page.on('pageerror', (error) => console.log('PAGEERROR', error.message));
      page.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
      await page.goto('/');
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      const step = 640;
      for (let y = 0, part = 0; y < height; y += step, part++) {
        await page.evaluate((top) => scrollTo(0, top), y);
        await shoot(page, `landing-${String(part).padStart(2, '0')}`, false);
      }
    });
  });
}
