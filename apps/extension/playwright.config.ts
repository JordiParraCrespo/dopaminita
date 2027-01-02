import { defineConfig } from '@playwright/test';

/**
 * The built extension, loaded into a real Chrome. `pnpm --filter
 * @dopaminita/extension e2e` after `build`.
 *
 * The specs play the API and the blocked sites themselves
 * (`playwright/fixtures.ts`), so this runs with nothing else up, and touches
 * none of those sites. What it proves is the extension: that Chrome accepts
 * the manifest, that a site falls asleep and wakes up, and that its pages and
 * its worker agree. The API has a suite of its own.
 *
 * `CHROME_PATH` runs it in a Chrome that is installed already, where
 * Playwright's own is not. It has to be Chromium or Chrome for Testing: the
 * Chrome people use ignores `--load-extension`.
 */
export default defineConfig({
  testDir: './playwright',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? 'github' : 'list',
  use: { trace: 'retain-on-failure' },
});
