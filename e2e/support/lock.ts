import { type APIRequestContext, type Browser, expect, type Page } from '@playwright/test';
import { WEB_URL } from '../playwright.config';
import type { TestUser } from './auth';
import { phone, provisionedUser } from './web';

const PLUSHES = ['bruna', 'nil', 'mar'] as const;

export interface Owner {
  page: Page;
  api: APIRequestContext;
  user: TestUser;
  /** The guardians' pages, each on its own phone, in the order they were named. */
  guardians: Page[];
}

async function send<T>(api: APIRequestContext, path: string, data: object = {}): Promise<T> {
  const response = await api.post(`/api/v1${path}`, { data });
  expect(response.ok(), `POST ${path}: ${await response.text()}`).toBe(true);
  return (response.status() === 204 ? undefined : await response.json()) as T;
}

/** Opens an invitation and takes the key, as whoever got the link would. */
export async function takeTheKey(browser: Browser, url: string, locale?: string): Promise<Page> {
  const page = await phone(browser, { locale });
  await page.goto(url);
  const isIn = page.waitForResponse(/\/guardian\/[0-9a-f-]{36}$/);
  await page.getByRole('button', { name: /I will hold the key|Guardaré la llave/ }).click();
  await expect(page).toHaveURL(/\/g\/[0-9a-f-]{36}$/);
  await isIn;
  return page;
}

/**
 * An owner with X and Instagram blocked and somebody holding the key. The lock
 * is made through the API; the keys are taken on the guardians' own pages.
 */
export async function ownerWith(
  browser: Browser,
  names: readonly string[] = ['Mum'],
  { handOver = true } = {},
): Promise<Owner> {
  const { api, user } = await provisionedUser('owner');
  for (const [service, name] of [
    ['x', 'X'],
    ['instagram', 'Instagram'],
  ]) {
    await send(api, '/blocks', { service, name });
  }
  const guardians: Page[] = [];
  for (const [index, name] of names.entries()) {
    const { url } = await send<{ url: string }>(api, '/guardians', {
      name,
      character: PLUSHES[index % PLUSHES.length],
      locale: 'en',
    });
    guardians.push(await takeTheKey(browser, url));
  }
  if (handOver) await send(api, '/lock/hand-over');

  const context = await browser.newContext({
    baseURL: WEB_URL,
    storageState: await api.storageState(),
  });
  const page = await context.newPage();
  return { page, api, user, guardians };
}

/** Asks for X from the chat. */
export async function askForX(page: Page, reason = ''): Promise<void> {
  await page.goto('/home');
  await page.getByRole('button', { name: 'Ask to open something' }).click();
  await page.getByRole('button', { name: 'X', exact: true }).click();
  if (reason) await page.getByLabel('Why do you want it?').fill(reason);
  await page.getByRole('button', { name: 'Ask my guardians' }).click();
  await expect(page.getByRole('button', { name: 'Never mind' })).toBeVisible();
}

/** Where a PIN is typed. It is there once a guardian said yes, which the page hears by itself. */
export const pinField = (page: Page) => page.getByRole('textbox', { name: /^Ask .+ for the PIN$/ });

/** Says yes on a guardian's page and reads the PIN from it. */
export async function readPin(guardian: Page): Promise<string> {
  await guardian.reload();
  await guardian.getByRole('button', { name: /^(Give a PIN|Make a new one)$/ }).click();
  const pin = guardian.getByRole('status', { name: /^\d \d \d \d$/ });
  return ((await pin.getAttribute('aria-label')) ?? '').replaceAll(' ', '');
}

/** The same length, and never right. */
export const notThe = (pin: string) => String((Number(pin) + 1) % 10_000).padStart(4, '0');
