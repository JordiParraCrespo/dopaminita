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
  const findPushTargets = vi.fn(async (id: string) => [
    { deviceId: `${id}-phone`, endpoint: 'https://push.example.com', p256dh: 'p', auth: 'a' },
  ]);
  return new FarewellAdapter(
    { findByOwner: async () => guardians } as unknown as GuardianRepositoryPort,
    { findPushTargets } as unknown as GuardianDeviceRepositoryPort,
    { findOneById: async () => Some({ firstName: 'Ana' }) } as unknown as UserRepositoryPort,
    new I18nService({ bundles: { en, es }, defaultLocale: 'en' }),
  );
}

describe('FarewellAdapter', () => {
  it('owes each a note in their language, with where to reach them since nobody will know', async () => {
    const owed = await setup([mum, nil, invited]).prepare('ana');

    expect(owed.map(({ queue }) => queue)).toEqual(['notes', 'notes']);
    expect(owed.map(({ payload }) => payload)).toMatchObject([
      { guardianId: 'mum', note: { title: 'Ana ha eliminado su cuenta', tag: 'farewell-ana' } },
      { guardianId: 'nil', note: { title: 'Ana deleted their account', tag: 'farewell-ana' } },
    ]);
    const [{ payload }] = owed;
    expect(payload.note).not.toHaveProperty('url');
    expect(payload.reader).toMatchObject({
      locale: 'es',
      email: 'mum@example.com',
      targets: [{ deviceId: 'mum-phone' }],
    });
  });

  it('owes nothing when nobody holds a key', async () => {
    await expect(setup([invited]).prepare('ana')).resolves.toEqual([]);
    await expect(setup([]).prepare('ana')).resolves.toEqual([]);
  });
});
