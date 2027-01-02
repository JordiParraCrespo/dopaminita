import { expect } from '@playwright/test';
import { test } from '../../support/web';

/** As it is built, and as `pnpm dev` serves it. */
const THE_APP = /\/assets\/index-[\w-]+\.js|\/src\/main\.tsx/;
const THE_PAGE = /\/assets\/join-[\w-]+\.js|\/join\.tsx\?tsr-split/;

test('an app that never comes says what to do, after a while', async ({ page }) => {
  await page.route(THE_APP, (route) => route.abort());
  await page.goto('/g/join#any');

  const english = page.getByText('I am taking too long.');
  await expect(english).toBeAttached();
  await expect(english).toBeHidden();

  await page.evaluate(() => {
    for (const animation of document.getAnimations())
      if (animation instanceof CSSAnimation && animation.animationName === 'late')
        animation.finish();
  });
  await expect(english).toBeVisible();
  await expect(page.getByText('Estoy tardando demasiado.')).toBeVisible();
});

test('a page whose file does not arrive says so, and comes with the next try', async ({ page }) => {
  await page.route(THE_PAGE, (route) => route.abort());
  await page.goto('/g/join#any');
  await expect(page.getByRole('heading')).toHaveText('I could not open this page');

  await page.unroute(THE_PAGE);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading')).toHaveText('This link is not complete');
});
