import type { Page } from '@playwright/test';
import { expect, PASSWORD, TOTP, test, USER } from './fixtures';

/**
 * Signing in, in Chrome. What breaks if these fail: Chrome refuses the
 * manifest, or the worker throws on start, and the extension is greyed out for
 * everybody who updates; or one page believes that nobody is signed in while
 * another shows the account.
 */
test.use({ signedIn: false });

async function signIn(page: Page, password = PASSWORD) {
  await page.getByLabel('Email', { exact: true }).fill(USER.email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
}
const askMine = (page: Page) => page.getByRole('button', { name: 'Ask my guardians' });
const asksToSignIn = (page: Page) => page.getByRole('heading', { name: 'Sign in to Dopaminita' });

test('Chrome accepts the manifest', async ({ extension }) => {
  const manifest = await extension.worker.evaluate(() => chrome.runtime.getManifest());

  expect(manifest.manifest_version).toBe(3);
  expect(manifest.name).toBe('Dopaminita');
  expect(manifest.permissions).toEqual([
    'alarms',
    'declarativeNetRequest',
    'notifications',
    'storage',
  ]);
});

test('a first install opens the options page, which asks to sign in', async ({
  context,
  extension,
}) => {
  const [options] = context.pages().filter((page) => page.url().endsWith('/options.html'));

  expect(new URL(options.url()).host).toBe(new URL(extension.worker.url()).host);
  await expect(asksToSignIn(options)).toBeVisible();
  await expect(options.getByText('reads none of the pages you visit')).toBeVisible();
});

test('before anybody signs in every site opens', async ({ context, extension }) => {
  await extension.look();
  const tab = await context.newPage();
  await tab.goto('https://x.com/home');
  await expect(tab.getByText('This is x.com')).toBeVisible();
});

test('signing in from the popup puts the sites to sleep, the open tabs too', async ({
  context,
  extension,
}) => {
  const tab = await context.newPage();
  await tab.goto('https://x.com/home');
  const popup = await extension.open('popup.html');
  await signIn(popup);

  await expect(askMine(popup)).toBeVisible();
  await expect(tab.getByRole('heading', { name: 'X is asleep' })).toBeVisible();
});

test('a wrong password stays on the sign-in screen and says so', async ({ extension }) => {
  const popup = await extension.open('popup.html');
  await signIn(popup, 'not it');

  await expect(popup.getByRole('alert')).toBeVisible();
  await expect(asksToSignIn(popup)).toBeVisible();
});

test.describe('with two-factor on', () => {
  test.use({ twoFactor: true });

  test('the password step asks for a code, and the code signs in', async ({ extension }) => {
    const popup = await extension.open('popup.html');
    await signIn(popup);

    const code = popup.getByRole('textbox').first();
    await expect(code).toBeVisible();
    await code.fill(TOTP);
    await popup.getByRole('button', { name: /verify/i }).click();

    await expect(askMine(popup)).toBeVisible();
  });
});

test('signing in and out on one page is signing in and out on all of them', async ({
  extension,
}) => {
  const options = await extension.open('options.html');
  await expect(asksToSignIn(options)).toBeVisible();
  const popup = await extension.open('popup.html');
  await signIn(popup);

  // No reload: `session/changed` told the other page to look again.
  await expect(options.getByText('Ada Lovelace')).toBeVisible();
  await options.getByRole('button', { name: 'Sign out' }).click();
  await expect(asksToSignIn(options)).toBeVisible();
  await expect(asksToSignIn(popup)).toBeVisible();
});
