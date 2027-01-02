import { type Browser, test as base, devices, expect, type Page } from '@playwright/test';
import { signedUpContext, type TestUser } from './auth';

/**
 * What every browser spec starts from. A test opens a window for each person in
 * it, and an open window goes on asking for news: whatever one test leaves open
 * slows down all that come after it.
 */
export const test = base.extend<{ closesWhatItOpened: undefined }>({
  closesWhatItOpened: [
    async ({ browser }, use) => {
      await use(undefined);
      await Promise.all(browser.contexts().map((context) => context.close()));
    },
    { auto: true },
  ],
});

export async function registerThroughUi(page: Page, user: TestUser): Promise<void> {
  await page.goto('/register');
  await page.fill('#firstName', user.firstName);
  await page.fill('#lastName', user.lastName);
  await page.fill('#email', user.email);
  await page.fill('#password', user.password);
  await page.getByRole('button', { name: 'Create account', exact: true }).click();
}

export async function loginThroughUi(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.fill('#email', email);
  await page.fill('#password', password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}

/**
 * Signs in through the real form and waits for the home page, all of it: a test
 * goes elsewhere at once, Safari's engine drops what is still on its way then,
 * and the app takes that for a file that got lost and loads the page again.
 */
export async function signInAs(
  page: Page,
  user: { email: string; password: string },
): Promise<void> {
  await loginThroughUi(page, user.email, user.password);
  await expect(page).toHaveURL(/\/home/, { timeout: 30_000 });
  await page.waitForLoadState('networkidle');
}

/** An account made through the API, so a spec spends its time on its own screen. */
export async function provisionedUser(prefix = 'user') {
  const { api, user, userId } = await signedUpContext(prefix);
  return { api, user, userId };
}

/** Somebody else's phone: its own cookies, its own storage, and a small screen. */
export async function phone(browser: Browser, options: { locale?: string } = {}): Promise<Page> {
  const engine = browser.browserType().name();
  const { defaultBrowserType: _, ...model } =
    devices[engine === 'webkit' ? 'iPhone 15' : 'Pixel 7'];
  // Playwright's Firefox plays no phones, only a window of that size.
  const device = engine === 'firefox' ? { viewport: model.viewport, hasTouch: true } : model;
  const context = await browser.newContext({ ...device, ...options });
  return context.newPage();
}

/**
 * Keeps whatever code the page asks for next from arriving, as a slow line
 * does for seconds. What it gives back lets it through.
 */
export async function slowLine(page: Page): Promise<() => void> {
  let arrives = () => {};
  const line = new Promise<void>((resolve) => {
    arrives = resolve;
  });
  await page.route('**/assets/**', async (route) => {
    await line;
    await route.continue();
  });
  return arrives;
}

/**
 * Reloads with what the browser remembers thrown away.
 *
 * The query cache is kept in local storage and counts as fresh for a minute, so
 * a plain reload can draw the values the page itself just wrote. Only a reload
 * with nothing to fall back on proves that they came from the API. The session
 * is in an httpOnly cookie, so this signs nobody out.
 */
export async function reloadFromServer(page: Page): Promise<void> {
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
}
