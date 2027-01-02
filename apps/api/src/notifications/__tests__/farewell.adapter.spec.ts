import { I18nService } from '@dopaminita/backend-i18n';
import en from '@dopaminita/translations/en/index.json';
import es from '@dopaminita/translations/es/index.json';
import { Some } from 'oxide.ts';
import { describe, expect, it, vi } from 'vitest';
import type { GuardianRepositoryPort } from '../../guardians/database/guardian.repository.port';
import type { GuardianDeviceRepositoryPort } from '../../guardians/database/guardian-device.repository.port';
import type { UserRepositoryPort } from '../../users/database/user.repository.port';
import { FarewellAdapter } from '../infrastructure/farewell.adapter';

const mum = { id: 'mum', isActive: true, locale: 'es', email: 'mum@example.com' };
const nil = { id: 'nil', isActive: true, locale: 'en', email: null };
const invited = { id: 'later', isActive: false, locale: 'en', email: null };

function setup(guardians: object[]) {
  const add = vi.fn();
  const findPushTargets = vi.fn(async (id: string) => [
    { deviceId: `${id}-phone`, endpoint: 'https://push.example.com', p256dh: 'p', auth: 'a' },
  ]);
  const adapter = new FarewellAdapter(
    { add },
    { findByOwner: async () => guardians } as unknown as GuardianRepositoryPort,
    { findPushTargets } as unknown as GuardianDeviceRepositoryPort,
    { findOneById: async () => Some({ firstName: 'Ana' }) } as unknown as UserRepositoryPort,
    new I18nService({ bundles: { en, es }, defaultLocale: 'en' }),
  );
  return { adapter, add, findPushTargets };
}

describe('FarewellAdapter', () => {
  it('says nothing until it is told that the account is gone', async () => {
    const { adapter, add } = setup([mum]);
    const tell = await adapter.prepare('ana');
    expect(add).not.toHaveBeenCalled();
    await tell();
    expect(add).toHaveBeenCalledTimes(1);
  });

  it('tells each in their language, with where to reach them since nobody will know', async () => {
    const { adapter, add, findPushTargets } = setup([mum, nil, invited]);
    const tell = await adapter.prepare('ana');
    findPushTargets.mockRejectedValue(new Error('They are gone'));
    await tell();

    expect(add.mock.calls.map(([, id, note]) => [id, note.title])).toEqual([
      ['mum', 'Ana ha eliminado su cuenta'],
      ['nil', 'Ana deleted their account'],
    ]);
    const [key, , note, reader] = add.mock.calls[0];
    expect(key).toBe('farewell-ana');
    expect(note).not.toHaveProperty('url');
    expect(reader).toMatchObject({
      locale: 'es',
      email: 'mum@example.com',
      targets: [{ deviceId: 'mum-phone' }],
    });
  });

  it('has nobody to tell when nobody holds a key', async () => {
    const { adapter, add } = setup([invited]);
    await (await adapter.prepare('ana'))();
    expect(add).not.toHaveBeenCalled();
  });
});
