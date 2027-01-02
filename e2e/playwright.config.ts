import { defineConfig, devices } from '@playwright/test';

/**
 * The product from the outside, in three projects:
 *   - `api` drives the sign-in endpoints and the REST routes behind them with
 *     `request` only, so it needs no browser.
 *   - `web` drives `apps/web`: the owner in one window and the guardians, on
 *     their phones, in others.
 *   - `landing` drives the page that tells people about it.
 *
 * The browser is Chromium. `E2E_BROWSER=webkit` is the engine of Safari, and of
 * every browser on an iPhone: a guardian's phone may well be one. `firefox` is
 * Firefox.
 *
 * They need what `pnpm build` leaves, and the Postgres and Redis of
 * `pnpm docker:dev`. Whatever of the three apps is not running is started from
 * its build; one that is, `pnpm dev` included, is used as it is.
 *
 * The extension has its own suite, in `apps/extension/playwright`, because it needs a
 * Chrome with the extension in it.
 */
export const API_URL = process.env.API_URL ?? 'http://localhost:3001';
export const WEB_URL = process.env.WEB_URL ?? 'http://localhost:3000';
export const LANDING_URL = process.env.LANDING_URL ?? 'http://localhost:3004';

/**
 * Where the API's output goes, which is also its mailbox: with
 * `EMAIL_PROVIDER=console` every email is a line of it. Name the file when the
 * API is started by hand.
 */
export const API_LOG = process.env.API_LOG ?? '/tmp/api.log';

// Playwright's own Chromium unless this names another one.
const launchOptions = { executablePath: process.env.CHROME_PATH || undefined };
const ENGINES: Record<string, (typeof devices)[string]> = {
  webkit: devices['Desktop Safari'],
  firefox: devices['Desktop Firefox'],
};
const browser = ENGINES[process.env.E2E_BROWSER ?? ''] ?? {
  ...devices['Desktop Chrome'],
  launchOptions,
};

export default defineConfig({
  testDir: './tests',
  // Auth flows mutate shared rows (sessions, verification tokens) for the user
  // under test; every test mints its own user, so files can run in parallel.
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  // Every artifact lands under a directory Biome and git already ignore, so a
  // local run never leaves generated output for `pnpm check` to lint.
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['json', { outputFile: 'test-results/results.json' }],
  ],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  // The rate-limit test deliberately trips the per-IP throttle, which would
  // then refuse every other test sharing that IP. Run it on its own with
  // `pnpm --filter @dopaminita/e2e e2e:ratelimit`.
  grepInvert: process.env.RUN_RATE_LIMIT ? undefined : /@ratelimit/,
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    actionTimeout: 15_000,
  },
  webServer: [
    {
      command: `node dist/main > ${API_LOG} 2>&1`,
      cwd: '../apps/api',
      url: `${API_URL}/api/v1/health`,
      reuseExistingServer: true,
    },
    {
      command: `pnpm exec vite preview --strictPort --port ${new URL(WEB_URL).port}`,
      cwd: '../apps/web',
      url: WEB_URL,
      reuseExistingServer: true,
    },
    {
      // Left to itself, Astro goes to the background when an agent starts it.
      command: `pnpm exec astro preview --ignore-lock --port ${new URL(LANDING_URL).port}`,
      cwd: '../apps/landing',
      url: LANDING_URL,
      reuseExistingServer: true,
    },
  ],
  projects: [
    {
      name: 'api',
      testDir: './tests/api',
      use: { baseURL: API_URL },
    },
    {
      name: 'web',
      testDir: './tests/web',
      use: { ...browser, baseURL: WEB_URL },
    },
    {
      name: 'landing',
      testDir: './tests/landing',
      use: { ...browser, baseURL: LANDING_URL },
    },
  ],
});
