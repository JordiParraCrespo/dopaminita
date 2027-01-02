import { expect, type Page } from '@playwright/test';
import { ownerWith } from '../../support/lock';
import { test } from '../../support/web';

/**
 * Safari takes a script it asked for ahead for one that nobody used, when the
 * server says that the one it has from the page before is still good. The
 * preview server makes it ask each time; `nginx.conf` does not.
 */
const NO_NEWS = /was preloaded using link preload but not used/;

/**
 * The preview server sends the policy of `nginx.conf`, and a browser writes
 * what that policy refused in the console of a page that may look right.
 */
function listen(page: Page, said: string[]) {
  page.on('console', (message) => {
    if (!['error', 'warning'].includes(message.type()) || NO_NEWS.test(message.text())) return;
    said.push(`${page.url()}: ${message.text()} (${message.location().url})`);
  });
  page.on('pageerror', (error) => said.push(`${page.url()}: ${error.message}`));
}

async function look(page: Page, paths: readonly string[], said: string[]) {
  listen(page, said);
  for (const path of paths) {
    await page.goto(path);
    await expect(page.getByRole('main')).toBeVisible();
    await page.waitForLoadState('networkidle');
  }
}

test('no page has anything to say to the console', async ({ browser, page }) => {
  const said: string[] = [];
  await look(page, ['/login', '/register', '/forgot-password', '/privacy', '/terms'], said);

  const owner = await ownerWith(browser);
  await look(owner.page, ['/home', '/apps', '/guardians', '/devices', '/settings'], said);
  const [mum] = owner.guardians;
  await look(mum, [new URL(mum.url()).pathname], said);

  expect(said).toEqual([]);
});
