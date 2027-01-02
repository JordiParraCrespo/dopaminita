import { expect, type Page, test } from '@playwright/test';
import { LANDING_URL, WEB_URL } from '../../playwright.config';
import { expectForEverybody } from '../../support/accessibility';

/** The public page: it has no API behind it, and reads the same without scripts. */

const pin = (page: Page) => page.getByRole('textbox', { name: 'Mum’s PIN' });
const ask = (page: Page) => page.getByRole('button', { name: 'Ask to open X' });

test.beforeEach(({ page }) => {
  // What goes wrong in the console is a failure, whatever the page looks like.
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('the chat opens X with the PIN that mum says, and not with another', async ({ page }) => {
  await page.goto('/');
  await ask(page).click();
  await expect(page.getByText('All right. It is 4271.')).toBeVisible();

  await pin(page).pressSequentially('1111');
  await expect(page.getByText('That is not it. Listen to your mum.')).toBeVisible();
  await expect(pin(page)).toHaveValue('');
  await pin(page).pressSequentially('4271');
  await expect(page.getByText('X is awake.')).toContainText(/14:5\d|15:00/);

  await page.getByRole('button', { name: 'Do it again' }).click();
  await expect(ask(page)).toBeFocused();
  await expect(page.getByText('X is awake.')).toBeHidden();
});

test('each language leads to the other', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Language' }).getByText('Español').click();
  await expect(page).toHaveURL(`${LANDING_URL}/es/`);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page.getByRole('button', { name: 'Pedir que se abra X' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Idioma' }).getByText('English').click();
  await expect(ask(page)).toBeVisible();
});

test('the theme follows the computer until somebody picks one', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).toHaveClass(/dark/);

  await page.getByRole('switch', { name: 'Dark theme' }).click();
  await expect(html).not.toHaveClass(/dark/);
  await page.goto('/es/');
  await expect(html).not.toHaveClass(/dark/);
});

test('every link of the page leads somewhere', async ({ page }) => {
  await page.goto('/');
  const hrefs = await page
    .getByRole('link')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
  expect(hrefs.length).toBeGreaterThan(8);
  for (const href of new Set(hrefs)) {
    if (href.startsWith('#')) {
      await expect(page.locator(href), href).toHaveCount(1);
    } else if (href.startsWith('/')) {
      expect((await page.request.get(href)).status(), href).toBe(200);
    } else {
      expect(href).toContain(WEB_URL);
    }
  }
});

test('the plush at the top starts to move, unless somebody asked for less of that', async ({
  page,
}) => {
  const plush = page.locator('[data-hero-clip]');
  const shown = () =>
    plush.evaluate((image: HTMLImageElement) => new URL(image.currentSrc).pathname);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const clip = await plush.getAttribute('data-hero-clip');
  await expect.poll(shown).toBe(clip);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload({ waitUntil: 'networkidle' });
  expect(await shown()).not.toBe(clip);
});

test('a part comes up as it enters the window, and is whole halfway', async ({ page }) => {
  await page.goto('/');
  const part = page.getByRole('listitem').filter({ hasText: 'Give away the key' });
  const bringTo = (share: number) =>
    part.evaluate((element, share) => {
      const { top } = element.getBoundingClientRect();
      scrollTo({ top: scrollY + top - innerHeight * share, behavior: 'instant' });
    }, share);

  await bringTo(0.98);
  // Firefox ties nothing to the scroll yet: there, every part is whole at once.
  const comesUp = await page.evaluate(() => CSS.supports('animation-timeline', 'view()'));
  await expect(part).toHaveCSS('opacity', comesUp ? /^0/ : '1');
  await bringTo(0.4);
  await expect(part).toHaveCSS('opacity', '1');
});

test('on a phone the menu leads to a part of the page, and gets out of the way', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const menu = page.getByRole('navigation', { name: 'Sections of this page' });
  await expect(menu).toBeHidden();

  await page.locator('summary[aria-label="Menu"]').click();
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();

  await page.keyboard.press('Enter');
  await menu.getByRole('link', { name: 'Questions' }).click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(/#questions$/);
  await expect(page.getByRole('heading', { name: 'Questions' })).toBeInViewport();
});

test('nothing sticks out of a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ['/', '/es/', '/nowhere']) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    // The header is fixed, and what leaves it does not widen the page.
    const bar = page.getByRole('banner').locator('> div');
    expect(await bar.evaluate((div) => div.scrollWidth - div.clientWidth), path).toBe(0);
  }
});

test.describe('without scripts', () => {
  test.use({ javaScriptEnabled: false });

  test('the whole story is there to read', async ({ page }) => {
    await page.goto('/');
    for (const line of [
      'Can I open X for 15 minutes?',
      'A meme. Really?',
      'All right. It is 4271.',
      'X is awake.',
    ]) {
      await expect(page.getByText(line)).toBeVisible();
    }
    await expect(ask(page)).toBeHidden();
    await expect(page.getByRole('switch', { name: 'Dark theme' })).toBeHidden();
  });
});

test('an address that does not exist says so, and leads back', async ({ page }) => {
  const response = await page.goto('/nowhere');
  expect(response?.status()).toBe(404);
  await page.getByRole('main').getByRole('link').first().click();
  await expect(ask(page)).toBeVisible();
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`everybody can read and use it, ${colorScheme}`, async ({ page }) => {
    // With less motion, everything is there from the start.
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    for (const path of ['/', '/es/', '/no/such/door']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectForEverybody(page, path);
    }
  });
}
