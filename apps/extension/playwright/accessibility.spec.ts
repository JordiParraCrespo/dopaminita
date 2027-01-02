import { AxeBuilder } from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, openX, saysYes, test, waiting } from './fixtures';

/** Everybody can read and use every page of the extension, with the lights on and off. */

async function expectForEverybody(page: Page, where: string) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const faults = violations.flatMap(({ id, nodes }) =>
    nodes.map(({ target, failureSummary }) => `${id}: ${target} ${failureSummary}`),
  );
  expect.soft(faults, where).toEqual([]);
}

for (const colorScheme of ['light', 'dark'] as const) {
  test(`what is asleep, the popup and the options, ${colorScheme}`, async ({
    api,
    context,
    extension,
  }) => {
    const tab = await context.newPage();
    await tab.emulateMedia({ colorScheme });
    await tab.goto('https://x.com/home');
    await expect(tab.getByRole('button', { name: 'Ask my guardians' })).toBeVisible();
    await expectForEverybody(tab, 'asleep');

    const popup = await extension.open('popup.html');
    await popup.emulateMedia({ colorScheme });
    await expect(popup.getByRole('button', { name: 'X', exact: true })).toBeVisible();
    await expectForEverybody(popup, 'popup');
    const options = await extension.open('options.html');
    await options.emulateMedia({ colorScheme });
    await expect(options.getByText('Ada Lovelace')).toBeVisible();
    await expectForEverybody(options, 'options');

    await tab.getByRole('button', { name: 'Ask my guardians' }).click();
    await expect(tab.getByRole('heading', { name: 'Waiting for Mum' })).toBeVisible();
    await expectForEverybody(tab, 'waiting');
    api.lock.request = waiting({ answers: saysYes() });
    await tab.getByLabel('Ask Mum for the PIN').fill('0000');
    await expect(tab.getByText('That is not it. 4 tries left.')).toBeVisible();
    await expectForEverybody(tab, 'a wrong PIN');
    openX(api, 60_000);
    await popup.reload();
    await expect(popup.getByRole('button', { name: 'Lock it now' })).toBeVisible();
    await expectForEverybody(popup, 'X is open');
  });
}

test.describe('signed out', () => {
  test.use({ signedIn: false });

  test('signing in', async ({ extension }) => {
    for (const name of ['popup.html', 'options.html']) {
      const page = await extension.open(name);
      await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
      await expectForEverybody(page, name);
    }
  });
});
