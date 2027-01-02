import { expect } from '@playwright/test';
import { askForX, notThe, ownerWith, pinField, readPin, takeTheKey } from '../../support/lock';
import { provisionedUser, signInAs, test } from '../../support/web';

/**
 * What the product is for: an app is closed, a friend says a PIN, and it opens
 * for a while. The owner is in one window and every guardian on a phone.
 */

test('somebody new locks themselves out', async ({ browser, page }) => {
  const { user } = await provisionedUser('new');
  await signInAs(page, user);

  await page.getByRole('button', { name: 'X', exact: true }).click();
  await expect(page.getByRole('button', { name: 'X', exact: true, pressed: true })).toBeVisible();
  await expect(page.getByText('Now, who holds the key?')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hand over the keys' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Invite a guardian' }).click();
  await page.getByLabel('What do you call them?').fill('Mum');
  await page.getByRole('button', { name: 'Make the link' }).click();
  const link = await page.getByRole('dialog').locator('input[readonly]').inputValue();
  await page.getByRole('button', { name: 'Done' }).click();

  const mum = await takeTheKey(browser, link);
  await expect(mum.getByText('You will hold Test’s key')).toBeVisible();

  await page.getByRole('button', { name: 'Hand over the keys' }).click();
  await page.getByRole('button', { name: 'Hand them over' }).click();
  await expect(page.getByRole('button', { name: 'Ask to open something' })).toBeVisible();
  await mum.reload();
  await expect(mum.getByText('You hold Test’s key')).toBeVisible();

  // What is locked can be added to, and not taken from.
  await page.getByRole('link', { name: 'Apps' }).click();
  await expect(page.getByText('Taking something away needs a guardian’s PIN')).toBeVisible();
  await page.getByRole('button', { name: 'Options for X' }).click();
  await expect(page.getByRole('menuitem', { name: 'Stop blocking' })).toBeDisabled();
});

test('the right PIN opens it for a while, and a wrong one does not', async ({ browser }) => {
  const { page, guardians } = await ownerWith(browser);
  const [mum] = guardians;
  await askForX(page, 'Somebody sent me a meme');
  await expect(page.getByText('Waiting for Mum')).toBeVisible();

  await mum.reload();
  await expect(mum.getByText('Somebody sent me a meme')).toBeVisible();
  const pin = await readPin(mum);

  await pinField(page).fill(notThe(pin));
  await expect(page.getByText('That is not it. 4 tries left.')).toBeVisible();
  await pinField(page).fill(pin);
  await expect(page.getByText('X is open', { exact: true })).toBeVisible();
  await expect(page.getByRole('timer')).toHaveText(/^1[45]:\d\d$/);

  await page.getByRole('button', { name: 'Lock it now' }).click();
  await expect(page.getByText('X is open', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ask to open something' })).toBeVisible();
});

test('a PIN is good for one opening', async ({ browser }) => {
  const { page, guardians } = await ownerWith(browser);
  await askForX(page);
  const first = await readPin(guardians[0]);
  await pinField(page).fill(first);
  await page.getByRole('button', { name: 'Lock it now' }).click();

  await askForX(page);
  let second = await readPin(guardians[0]);
  // One in ten thousand times they are the same, and then it proves nothing.
  test.skip(second === first, 'the same PIN came up twice');
  await pinField(page).fill(first);
  await expect(page.getByText(/That is not it/)).toBeVisible();
  second = second.padStart(4, '0');
  await pinField(page).fill(second);
  await expect(page.getByText('X is open', { exact: true })).toBeVisible();
});

test('five wrong PINs, and that one is worth nothing', async ({ browser }) => {
  const { page, guardians } = await ownerWith(browser);
  await askForX(page);
  const pin = await readPin(guardians[0]);
  const field = pinField(page);
  for (const left of ['4 tries', '3 tries', '2 tries', '1 try']) {
    await field.fill(notThe(pin));
    await expect(page.getByText(`That is not it. ${left} left.`)).toBeVisible();
  }
  await field.fill(notThe(pin));

  await expect(page.getByText('Too many tries. Ask for a new PIN.')).toBeVisible();
  await expect(field).toHaveCount(0);
  // The guardian can give another, which is a new chance and a new number.
  const next = await readPin(guardians[0]);
  await field.fill(next);
  await expect(page.getByText('X is open', { exact: true })).toBeVisible();
});

test('one guardian says no, and another can still say yes', async ({ browser }) => {
  const { page, guardians } = await ownerWith(browser, ['Mum', 'Leo']);
  const [mum, leo] = guardians;
  await askForX(page, 'I am bored');

  await mum.reload();
  await mum.getByRole('button', { name: 'Not now' }).click();
  await mum.getByRole('button', { name: 'Go for a walk' }).click();
  await expect(page.getByText('Go for a walk and tell me about it.').first()).toBeVisible();
  await expect(page.getByText('Mum said no.')).toBeVisible();

  const pin = await readPin(leo);
  await pinField(page).fill(pin);
  await expect(page.getByText('X is open', { exact: true })).toBeVisible();
});

test('the owner can take the question back', async ({ browser }) => {
  const { page, guardians } = await ownerWith(browser);
  await askForX(page, 'Never mind this');
  await page.getByRole('button', { name: 'Never mind' }).click();

  await expect(page.getByRole('button', { name: 'Ask to open something' })).toBeVisible();
  await guardians[0].reload();
  await expect(guardians[0].getByRole('button', { name: 'Give a PIN' })).toHaveCount(0);
});

test('the rules change only while a PIN lets them', async ({ browser }) => {
  const { page, guardians } = await ownerWith(browser);
  await page.goto('/apps');
  await page.getByRole('button', { name: 'Ask to change the rules' }).click();
  await page.getByRole('button', { name: 'Ask my guardians' }).click();

  await guardians[0].reload();
  await expect(guardians[0].getByText('Test wants to change the rules')).toBeVisible();
  const pin = await readPin(guardians[0]);
  await page.goto('/home');
  await pinField(page).fill(pin);
  await expect(page.getByText('You can change the rules')).toBeVisible();

  await page.getByRole('link', { name: 'Apps' }).click();
  await page.getByRole('button', { name: 'Options for Instagram' }).click();
  await page.getByRole('menuitem', { name: 'Stop blocking' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Stop blocking' }).click();
  await expect(page.getByText('Instagram')).toHaveCount(0);

  await page.getByRole('link', { name: 'Chat' }).click();
  await page.getByRole('button', { name: 'I am done, lock them' }).click();
  await page.getByRole('link', { name: 'Apps' }).click();
  await page.getByRole('button', { name: 'Options for X' }).click();
  await expect(page.getByRole('menuitem', { name: 'Stop blocking' })).toBeDisabled();

  await guardians[0].reload();
  await expect(guardians[0].getByText('Test stopped blocking Instagram')).toBeVisible();
});

test('turning it all off takes a PIN, and the guardians hear of it', async ({ browser }) => {
  const { page, guardians } = await ownerWith(browser);
  await page.goto('/settings');
  await expect(page.getByRole('button', { name: 'Turn it off' })).toBeDisabled();
  await page.getByRole('button', { name: 'Ask to change the rules' }).click();
  await page.getByRole('button', { name: 'Ask my guardians' }).click();

  const pin = await readPin(guardians[0]);
  await page.goto('/home');
  await pinField(page).fill(pin);
  await expect(page.getByText('You can change the rules')).toBeVisible();
  await page.goto('/settings');
  await page.getByRole('button', { name: 'Turn it off' }).click();
  await page.getByRole('button', { name: 'Turn the lock off' }).click();

  await expect(page.getByText('It is off: nothing is blocked')).toBeVisible();
  await guardians[0].reload();
  await expect(guardians[0].getByText('Test turned the lock off')).toBeVisible();
});
