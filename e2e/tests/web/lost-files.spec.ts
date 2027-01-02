import { expect, type Page } from '@playwright/test';
import { test } from '../../support/web';

/** As it is built, and as `pnpm dev` serves it. */
const THE_APP = /\/assets\/index-[\w-]+\.js|\/src\/main\.tsx/;
const ITS_LIBRARY = /\/assets\/vendor-query-[\w-]+\.js|\/deps\/@tanstack_react-query\.js/;
const THE_PAGE = /\/assets\/join-[\w-]+\.js|\/join\.tsx\?tsr-split/;
const ANOTHER_PAGE = /\/assets\/register-[\w-]+\.js|\/register\.tsx\?tsr-split/;

/** What is only true after a while, as if that had passed. */
const late = (page: Page) =>
  page.evaluate(() => {
    for (const animation of document.getAnimations())
      if (animation instanceof CSSAnimation && animation.animationName === 'late')
        animation.finish();
  });

test('an app that never comes says what to do, after a while', async ({ page }) => {
  await page.route(THE_APP, (route) => route.abort());
  await page.goto('/g/join#any');

  const english = page.getByText('I am taking too long.');
  await expect(english).toBeAttached();
  await expect(english).toBeHidden();
  await late(page);
  await expect(english).toBeVisible();
  await expect(page.getByText('Estoy tardando demasiado.')).toBeVisible();
});

test('a part of the app that was lost on the way is asked for again', async ({ page }) => {
  await page.route(ITS_LIBRARY, (route) => route.abort());
  await page.goto('/g/join#any');
  await expect(page.getByText('I am taking too long.')).toBeAttached();

  await page.unroute(ITS_LIBRARY);
  await page.reload();
  await expect(page.getByRole('heading')).toHaveText('This link is not complete');
});

test('a server that never answers is not waited for in silence', async ({ page }) => {
  await page.route('**/api/auth/get-session', () => {});
  await page.goto('/login');

  await expect(page.getByRole('status')).toBeVisible();
  await expect(page.getByText('I am taking too long.')).toBeHidden();
  await late(page);
  await expect(page.getByText('I am taking too long.')).toBeVisible();
});

test('a page whose file does not arrive says so, and comes with the next try', async ({ page }) => {
  await page.route(THE_PAGE, (route) => route.abort());
  await page.goto('/g/join#any');
  const loadsByItself = page.waitForEvent('load');
  await expect(page.getByRole('heading')).toHaveText('I could not open this page');
  await loadsByItself;
  await expect(page.getByRole('heading')).toHaveText('I could not open this page');

  await page.unroute(THE_PAGE);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading')).toHaveText('This link is not complete');
});

test('a page that a new version replaced comes by itself', async ({ page }) => {
  await page.goto('/login');
  await page.route(ANOTHER_PAGE, (route) => route.fulfill({ status: 404 }));
  await page.route('**/register', async (route) => {
    await page.unroute(ANOTHER_PAGE);
    await route.continue();
  });
  await page.getByRole('link', { name: 'Create an account' }).click();
  await expect(page.getByRole('heading')).toHaveText('I could not open this page');
  await expect(page.getByRole('heading')).toHaveText('Meet Dopaminita');
});

test('without a network the app stays, says so, and goes on when it is back', async ({
  context,
  page,
}) => {
  await page.goto('/login');
  const register = page.getByRole('link', { name: 'Create an account' });
  await expect(register).toBeVisible();

  await context.setOffline(true);
  await register.click();
  const tryAgain = page.getByRole('button', { name: 'Try again' });
  await tryAgain.click();
  await expect(page.getByRole('alert')).toContainText('Could not reach the server');
  await expect(page.getByRole('heading')).toHaveText('I could not open this page');

  await context.setOffline(false);
  await tryAgain.click();
  await expect(page.getByRole('heading')).toHaveText('Meet Dopaminita');
});

test('whoever leaves a page that is still on its way is not brought back', async ({ page }) => {
  await page.route(THE_PAGE, () => {});
  // Slower than the page that is left takes to notice.
  await page.route('**/login', async (route) => {
    await new Promise((go) => setTimeout(go, 500));
    await route.continue();
  });
  const onItsWay = page.waitForRequest(THE_PAGE);
  await page.goto('/g/join#any', { waitUntil: 'commit' });
  await onItsWay;

  await page.goto('/login');
  await expect(page.getByRole('link', { name: 'Create an account' })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
