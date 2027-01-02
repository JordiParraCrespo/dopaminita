import { expect, type Page } from '@playwright/test';
import { findUserByEmail } from '../../support/db';
import { ownerWith } from '../../support/lock';
import { totpCode } from '../../support/totp';
import {
  loginThroughUi,
  provisionedUser,
  reloadFromServer,
  signInAs,
  test,
} from '../../support/web';

const NEW_PASSWORD = 'Rotated!Password9';

async function signedIn(page: Page, section: string) {
  const { user, api } = await provisionedUser('settings');
  await signInAs(page, user);
  await page.goto(`/settings?section=${section}`);
  return { user, api };
}

test('every section has an address of its own, and back steps out of it', async ({ page }) => {
  await signedIn(page, 'profile');
  const nav = page.getByRole('navigation', { name: 'Settings' });
  for (const [link, title] of [
    ['Password', 'Password'],
    ['Sessions', 'Where you are signed in'],
    ['Look and language', 'Look and language'],
    ['The lock', 'The lock'],
    ['You', 'You'],
  ]) {
    await nav.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { name: title, level: 2 })).toBeVisible();
  }
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'The lock', level: 2 })).toBeVisible();

  await page.goto('/settings?section=nowhere');
  await expect(page.getByRole('heading', { name: 'The lock', level: 2 })).toBeVisible();
});

test('a new name is what the guardians read', async ({ browser }) => {
  const { page, guardians } = await ownerWith(browser);
  await page.goto('/settings?section=profile');
  const save = page.getByRole('button', { name: 'Save' });
  await page.getByLabel('First name').fill('Alex');
  await save.click();
  await expect(save).toBeDisabled();

  await reloadFromServer(page);
  await expect(page.getByLabel('First name')).toHaveValue('Alex');
  await guardians[0].reload();
  await expect(guardians[0].getByText('You hold Alex’s key')).toBeVisible();
});

test('a new password signs every other browser out', async ({ browser, page }) => {
  const { user } = await signedIn(page, 'password');
  const other = await (await browser.newContext()).newPage();
  await signInAs(other, user);

  const change = async (current: string) => {
    await page.getByLabel('Current password').fill(current);
    await page.getByLabel('New password').fill(NEW_PASSWORD);
    await page.getByLabel('Once more').fill(NEW_PASSWORD);
    await page.getByRole('button', { name: 'Change password' }).click();
  };
  await change('not-my-password-1');
  await expect(page.getByRole('alert').first()).toBeVisible();
  await change(user.password);
  await expect(page.getByText('Your other devices have been signed out.')).toBeVisible();

  await other.reload();
  await expect(other).toHaveURL(/\/login/);
  await loginThroughUi(other, user.email, user.password);
  await expect(other.getByRole('alert').first()).toContainText('Incorrect email or password.');
  await signInAs(other, { email: user.email, password: NEW_PASSWORD });
});

test('another browser can be signed out from here', async ({ browser, page }) => {
  const { user } = await signedIn(page, 'sessions');
  const other = await (await browser.newContext()).newPage();
  await signInAs(other, user);

  await reloadFromServer(page);
  await expect(page.getByText('This one')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out everywhere else' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sign out everywhere else' }).click();
  await expect(page.getByRole('button', { name: 'Sign out everywhere else' })).toHaveCount(0);

  // It finds out by itself, and comes back to where it was going.
  await other.getByRole('link', { name: 'Apps' }).click();
  await expect(other).toHaveURL(/\/login/);
  await other.fill('#email', user.email);
  await other.fill('#password', user.password);
  await other.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(other).toHaveURL(/\/apps/);

  await page.reload();
  await expect(page.getByText('This one')).toBeVisible();
});

test('two-step sign-in asks for a code, and a backup code works once', async ({
  browser,
  page,
}) => {
  const { user } = await signedIn(page, 'password');
  await page.getByRole('switch', { name: 'Two-step sign-in' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Password').fill(user.password);
  await dialog.getByRole('button', { name: 'Continue' }).click();
  const secret = ((await dialog.locator('code').first().textContent()) ?? '').replaceAll(/\s/g, '');
  await dialog.getByLabel('Code from your app').fill(totpCode(secret));
  await dialog.getByRole('button', { name: 'Turn on' }).click();
  const backup =
    (await dialog
      .getByRole('list', { name: 'Backup codes' })
      .getByRole('listitem')
      .first()
      .textContent()) ?? '';
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('switch', { name: 'Two-step sign-in' })).toBeChecked();

  const visit = async () => (await browser.newContext()).newPage();
  const withCode = await visit();
  await loginThroughUi(withCode, user.email, user.password);
  await expect(withCode).toHaveURL(/\/login/);
  await withCode.getByLabel('Authentication code').fill(totpCode(secret));
  await withCode.getByRole('button', { name: 'Verify' }).click();
  await expect(withCode).toHaveURL(/\/home/);

  for (const [attempt, lands] of [
    [await visit(), /\/home/],
    [await visit(), /\/login/],
  ] as const) {
    await loginThroughUi(attempt, user.email, user.password);
    await attempt.getByRole('button', { name: 'Use a backup code' }).click();
    await attempt.getByLabel('Backup code').fill(backup);
    await attempt.getByRole('button', { name: 'Verify' }).click();
    await expect(attempt).toHaveURL(lands);
  }
});

test('the language and the theme follow the account to another browser', async ({
  browser,
  page,
}) => {
  const { user } = await signedIn(page, 'preferences');
  const saved = page.waitForResponse(
    (response) =>
      response.request().method() === 'PUT' &&
      response.request().postData()?.includes('"es"') === true,
  );
  await page.getByRole('button', { name: 'Dark' }).click();
  await page.getByRole('button', { name: 'Español' }).click();
  await expect(page.getByRole('heading', { name: 'Aspecto e idioma' })).toBeVisible();
  await saved;

  const other = await (await browser.newContext()).newPage();
  await signInAs(other, user);
  await expect(other.getByText('¡Hola, Test!')).toBeVisible();
  await expect(other.locator('html')).toHaveClass(/dark/);
});

test('deleting the account takes the password, and the guardians are told', async ({ browser }) => {
  const { page, user, guardians } = await ownerWith(browser);
  await page.goto('/settings?section=profile');
  await page.getByRole('button', { name: 'Delete it' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Your password').fill('not-my-password-1');
  await dialog.getByRole('button', { name: 'Delete it' }).click();
  await expect(dialog.getByRole('alert').first()).toBeVisible();
  expect(await findUserByEmail(user.email)).toBeTruthy();

  await dialog.getByLabel('Your password').fill(user.password);
  await dialog.getByRole('button', { name: 'Delete it' }).click();
  await expect(page).toHaveURL(/\/login/);
  expect(await findUserByEmail(user.email)).toBeFalsy();
  await guardians[0].reload();
  await expect(guardians[0].getByText('This browser does not know you yet')).toBeVisible();
});
