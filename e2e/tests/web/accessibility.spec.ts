import { expect } from '@playwright/test';
import { expectForEverybody } from '../../support/accessibility';
import { askForX, notThe, ownerWith, pinField, readPin } from '../../support/lock';
import { test } from '../../support/web';

/** Everybody can read and use every page, with the lights on and off. */

for (const colorScheme of ['light', 'dark'] as const) {
  test(`before signing in, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    for (const [path, heading] of [
      ['/login', 'Welcome back'],
      ['/register', 'Meet Dopaminita'],
      ['/forgot-password', 'Forgot password'],
      ['/terms', 'Terms'],
      ['/privacy', 'Privacy'],
      ['/no/such/door', 'There is nothing behind this door'],
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible();
      await expectForEverybody(page, path);
    }
  });

  test(`the owner and a guardian, ${colorScheme}`, async ({ browser }) => {
    const { page, guardians } = await ownerWith(browser);
    const [mum] = guardians;
    for (const window of [page, mum]) await window.emulateMedia({ colorScheme });

    for (const path of [
      '/home',
      '/apps',
      '/guardians',
      '/devices',
      '/settings?section=lock',
      '/settings?section=profile',
      '/settings?section=password',
      '/settings?section=sessions',
      '/settings?section=preferences',
    ]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0);
      await expectForEverybody(page, path);
    }

    await page.goto('/settings?section=profile');
    await page.getByRole('button', { name: 'Delete it' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expectForEverybody(page, 'deleting the account');

    await page.goto('/apps');
    await page.getByRole('button', { name: 'Options for X' }).click();
    await expect(page.getByRole('menu')).toBeVisible();
    await expectForEverybody(page, 'the menu of an app');

    await askForX(page, 'Somebody sent me a meme');
    await expectForEverybody(page, 'waiting for a PIN');
    await mum.reload();
    await expect(mum.getByText('Somebody sent me a meme')).toBeVisible();
    await expectForEverybody(mum, 'a guardian who was asked');
    const pin = await readPin(mum);
    await expectForEverybody(mum, 'a guardian who gave a PIN');
    await pinField(page).fill(notThe(pin));
    await expect(page.getByText('That is not it. 4 tries left.')).toBeVisible();
    await expectForEverybody(page, 'a wrong PIN');
    await pinField(page).fill(pin);
    await expect(page.getByText('X is open', { exact: true })).toBeVisible();
    await expectForEverybody(page, 'X is open');
  });
}
