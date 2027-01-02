import { expect, type Page } from '@playwright/test';
import { newUser, VALID_PASSWORD } from '../../support/auth';
import { findUserByEmail } from '../../support/db';
import { emailWasSent, waitForEmailUrl } from '../../support/mail';
import {
  loginThroughUi,
  provisionedUser,
  registerThroughUi,
  signInAs,
  slowLine,
  test,
} from '../../support/web';

const NEW_PASSWORD = 'Rotated!Password9';

async function askForAReset(page: Page, email: string) {
  await page.goto('/forgot-password');
  await page.fill('#email', email);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
}

async function chooseANewPassword(page: Page) {
  await page.fill('#password', NEW_PASSWORD);
  await page.fill('#confirmPassword', NEW_PASSWORD);
  await page.getByRole('button', { name: 'Reset password' }).click();
}

test('somebody new signs up and lands on the home page', async ({ page }) => {
  const user = newUser('uireg');
  await registerThroughUi(page, user);

  await expect(page).toHaveURL(/\/home/);
  await expect(page.getByText('Hi Test! I am Dopaminita.')).toBeVisible();
  expect(await findUserByEmail(user.email), 'the account really exists').toBeTruthy();
});

test('on a slow line, both forms stay busy until the app is there', async ({ browser, page }) => {
  const user = newUser('uislow');
  await page.goto('/register');
  await page.fill('#firstName', user.firstName);
  await page.fill('#lastName', user.lastName);
  await page.fill('#email', user.email);
  await page.fill('#password', user.password);
  const appForTheNew = await slowLine(page);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL(/\/home/);
  // A button that looks as it did before asks to be pressed again.
  await expect(page.getByRole('button', { name: 'Creating account...' })).toBeDisabled();
  appForTheNew();
  await expect(page.getByText('Hi Test! I am Dopaminita.')).toBeVisible();

  const other = await (await browser.newContext()).newPage();
  await other.goto('/login');
  await other.fill('#email', user.email);
  await other.fill('#password', user.password);
  const app = await slowLine(other);
  await other.getByRole('button', { name: 'Sign in' }).click();
  await expect(other).toHaveURL(/\/home/);
  await expect(other.getByRole('button', { name: 'Signing in...' })).toBeDisabled();
  app();
  await expect(other.getByText('Hi Test! I am Dopaminita.')).toBeVisible();
});

test('an account speaks the language it was made in, and so do its emails', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'es-ES' });
  const page = await context.newPage();
  await page.goto('/register');
  const user = newUser('uies');
  await page.fill('#firstName', user.firstName);
  await page.fill('#lastName', user.lastName);
  await page.fill('#email', user.email);
  await page.fill('#password', user.password);
  await page.getByRole('button', { name: 'Crear cuenta', exact: true }).click();
  await expect(page.getByText('¡Hola, Test! Soy Dopaminita.')).toBeVisible();
  // What only a screen reader says is easily left in English.
  await expect(page.getByRole('region', { name: /^Avisos/ })).toBeAttached();
  await expect
    .poll(() => emailWasSent('EMAIL VERIFICATION', `${user.email} | Locale: es`))
    .toBe(true);

  // An English browser learns it from the account.
  const other = await (await browser.newContext({ locale: 'en-US' })).newPage();
  await signInAs(other, user);
  await expect(other.getByText('¡Hola, Test! Soy Dopaminita.')).toBeVisible();
});

test('confirming an address opens the app, and a link too old says so', async ({
  browser,
  page,
}) => {
  const user = newUser('uiconfirm');
  await registerThroughUi(page, user);
  const link = await waitForEmailUrl('EMAIL VERIFICATION', user.email);

  // The email is often read on a phone where nobody is signed in.
  const phone = await (await browser.newContext()).newPage();
  await phone.goto(link);
  await expect(phone).toHaveURL(/\/home/);

  const later = await (await browser.newContext()).newPage();
  await later.goto(link.replace(/token=[^&]+/, 'token=made.up.token'));
  await expect(later).toHaveURL(/\/login/);
  await expect(later.getByRole('alert')).toContainText('That link no longer works');
});

test('an address that is taken says so', async ({ browser, page }) => {
  const { user } = await provisionedUser('uidupe');
  await registerThroughUi(page, user);
  await expect(page.getByRole('alert').first()).toBeVisible();
  await expect(page).toHaveURL(/\/register/);

  // And whoever it belongs to still gets in with what they had.
  const own = await (await browser.newContext()).newPage();
  await signInAs(own, user);
});

test('whoever is signed in is not asked again', async ({ page }) => {
  const { user } = await provisionedUser('uilogin');
  await signInAs(page, user);
  for (const path of ['/login', '/register', '/']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/home/);
  }
});

test('a wrong password gets nobody in', async ({ page }) => {
  const { user } = await provisionedUser('uibadpw');
  await loginThroughUi(page, user.email, 'DefinitelyWrong123!');
  await expect(page.getByRole('alert').first()).toContainText('Incorrect email or password.');
  await expect(page).toHaveURL(/\/login/);
});

test('the right password is not called wrong when nobody looked at it', async ({ page }) => {
  let answer = { status: 502, contentType: 'text/html', body: '<h1>502 Bad Gateway</h1>' };
  await page.route('**/api/auth/sign-in/email', (route) => route.fulfill(answer));
  await page.goto('/login');
  await page.fill('#email', 'ada@example.com');
  await page.fill('#password', 'correct-horse-battery');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Could not reach the server');

  // What Better Auth says after ten tries in a minute.
  answer = {
    status: 429,
    contentType: 'text/plain',
    body: JSON.stringify({ message: 'Too many requests. Please try again later.' }),
  };
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Wait a minute');
});

test('what is not an address never reaches the API', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (request) => asked.push(request.url()));
  await loginThroughUi(page, 'not-an-email', 'short');
  await expect(page.locator('[data-invalid="true"]').first()).toBeVisible();
  expect(asked.filter((url) => url.includes('/api/auth/sign-in'))).toEqual([]);
});

test('a page behind the door waits for the sign-in, and then opens', async ({ page }) => {
  const { user } = await provisionedUser('uideep');
  await page.goto('/settings?section=sessions');
  await expect(page).toHaveURL(/\/login\?.*redirect=/);

  await page.fill('#email', user.email);
  await page.fill('#password', user.password);
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/settings\?section=sessions/);
});

test('signing out closes the door again', async ({ page }) => {
  const { user } = await provisionedUser('uilogout');
  await signInAs(page, user);
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Sign out' }).click();
  // Where the next person starts, and not on their way to somebody else's page.
  await expect(page).toHaveURL(/\/login$/);

  await page.goto('/home');
  await expect(page).toHaveURL(/\/login/);
});

test('a forgotten password is replaced through the link in the email', async ({ page }) => {
  const { user } = await provisionedUser('uireset');
  await askForAReset(page, user.email);

  await page.goto(await waitForEmailUrl('PASSWORD RESET', user.email));
  await chooseANewPassword(page);
  await page.getByRole('button', { name: 'Go to sign in' }).click();
  await expect(page.locator('#email')).toBeVisible();

  await loginThroughUi(page, user.email, VALID_PASSWORD);
  await expect(page.getByRole('alert').first()).toContainText('Incorrect email or password.');
  await signInAs(page, { email: user.email, password: NEW_PASSWORD });
});

test('asking for somebody who has no account looks the same, and writes to nobody', async ({
  page,
}) => {
  const ghost = `ghost-${Date.now().toString(36)}@e2e.dopaminita.test`;
  await askForAReset(page, ghost);
  // A letter for somebody real, asked for later, is how long to wait for this one.
  const { user } = await provisionedUser('uireal');
  await askForAReset(page, user.email);
  await waitForEmailUrl('PASSWORD RESET', user.email);
  expect(await emailWasSent('PASSWORD RESET', ghost)).toBe(false);
});

test('a reset link that is cut short or made up changes nothing', async ({ page }) => {
  await page.goto('/reset-password');
  await expect(page.getByText(/invalid or has expired/i)).toBeVisible();
  await expect(page.locator('#password')).toHaveCount(0);

  await page.goto('/reset-password?token=this-token-was-never-issued');
  await chooseANewPassword(page);
  await expect(page.getByRole('alert').first()).toBeVisible();
  await expect(page).toHaveURL(/\/reset-password/);
});
