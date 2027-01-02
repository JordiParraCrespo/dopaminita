import { beforeEach, expect, it, vi } from 'vitest';
import { createFakeChrome, type FakeChrome } from '@/runtime/__tests__/fake-chrome';
import { MINUTE, NOW, OWNER, SOMEBODY_ELSE } from '@/runtime/__tests__/lock.fixtures';
import { KNOWN_SITES } from '@/runtime/access';
import { deviceItem, installIdItem } from '@/runtime/items';
import { checkIn, registerDevice } from '../api';
import { deviceName, report } from '../device';

vi.mock('../api', () => ({
  registerDevice: vi.fn(async () => ({ id: 'device', goodbyeToken: 'token' })),
  checkIn: vi.fn(async () => 'heard'),
}));

/**
 * This Chrome on its owner's list. What breaks if these fail: the guardians
 * are not told that the extension was switched off or uninstalled.
 */
const now = NOW.getTime();
let fake: FakeChrome;
beforeEach(() => {
  vi.clearAllMocks();
  fake = createFakeChrome();
  fake.browser.access = new Set(KNOWN_SITES);
  vi.stubGlobal('chrome', fake.chrome);
  return () => vi.unstubAllGlobals();
});

const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36';
it.each([
  ['Chrome (Mac)', MAC, 'mac'],
  ['Edge (Windows)', `${MAC} Edg/159.0.0.0`, 'win'],
  ['Opera (Linux)', `${MAC} OPR/120.0.0.0`, 'linux'],
  ['Chrome (Chromebook)', MAC, 'cros'],
  ['Chrome', MAC, 'openbsd'],
])('calls itself %s', (name, userAgent, os) => {
  expect(deviceName(userAgent, os)).toBe(name);
});

it('registers once, with the page that says goodbye when it is uninstalled', async () => {
  await report(OWNER, now);
  await report(OWNER, now + MINUTE);

  expect(registerDevice).toHaveBeenCalledExactlyOnceWith({
    kind: 'chrome',
    name: 'Chrome (Mac)',
    installId: await installIdItem.get(),
    protection: 'on',
    version: '1.0.0',
  });
  expect(fake.browser.uninstallUrl).toBe('http://localhost:3000/goodbye#token');
  expect(checkIn).not.toHaveBeenCalled();
});

it('says that it is still here every half an hour', async () => {
  await report(OWNER, now);
  await report(OWNER, now + 31 * MINUTE);
  await report(OWNER, now + 32 * MINUTE);

  expect(checkIn).toHaveBeenCalledExactlyOnceWith('device', { protection: 'on', version: '1.0.0' });
});

it('says at once that it can no longer block, and that it can again', async () => {
  await report(OWNER, now);
  fake.browser.access.delete('instagram.com');
  await report(OWNER, now + MINUTE);
  expect(checkIn).toHaveBeenLastCalledWith('device', { protection: 'off', version: '1.0.0' });

  fake.browser.access.add('instagram.com');
  await report(OWNER, now + 2 * MINUTE);
  expect(checkIn).toHaveBeenLastCalledWith('device', { protection: 'on', version: '1.0.0' });
});

it('says it again until it is heard', async () => {
  await report(OWNER, now);
  fake.browser.access.clear();
  vi.mocked(checkIn).mockResolvedValueOnce('failed');
  await report(OWNER, now + MINUTE);
  await report(OWNER, now + 2 * MINUTE);
  await report(OWNER, now + 3 * MINUTE);

  expect(checkIn).toHaveBeenCalledTimes(2);
});

it('is the same device when it comes back to a list it was taken off', async () => {
  await report(OWNER, now);
  const installId = await installIdItem.get();
  vi.mocked(checkIn).mockResolvedValueOnce('unknown');
  await report(OWNER, now + 31 * MINUTE);

  expect(registerDevice).toHaveBeenCalledTimes(2);
  expect(registerDevice).toHaveBeenLastCalledWith(expect.objectContaining({ installId }));
});

it('registers for the next account too', async () => {
  await report(OWNER, now);
  await report(SOMEBODY_ELSE, now + MINUTE);

  expect(registerDevice).toHaveBeenCalledTimes(2);
  expect((await deviceItem.get())?.ownerId).toBe(SOMEBODY_ELSE);
});

it('tries again when registering fails', async () => {
  vi.mocked(registerDevice).mockResolvedValueOnce(null);
  await report(OWNER, now);
  expect(await deviceItem.get()).toBeNull();
  await report(OWNER, now + MINUTE);
  expect((await deviceItem.get())?.id).toBe('device');
});
