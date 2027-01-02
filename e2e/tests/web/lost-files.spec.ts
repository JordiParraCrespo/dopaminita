import { expect, type Page } from '@playwright/test';
import { test } from '../../support/web';

/** As it is built, and as `pnpm dev` serves it. */
const THE_APP = /\/assets\/index-[\w-]+\.js|\/src\/main\.tsx/;
const ITS_LIBRARY = /\/assets\/vendor-query-[\w-]+\.js|\/deps\/@tanstack_react-query\.js/;
const THE_PAGE = /\/assets\/join-[\w-]+\.js|\/join\.tsx\?tsr-split/;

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
  await expect(page.getByRole('heading')).toHaveText('I could not open this page');

  await page.unroute(THE_PAGE);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading')).toHaveText('This link is not complete');
});
