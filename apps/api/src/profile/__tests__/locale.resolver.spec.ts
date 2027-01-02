import { I18nService } from '@dopaminita/backend-i18n';
import { None, Some } from 'oxide.ts';
import { expect, it, vi } from 'vitest';
import { LocaleResolver } from '../application/locale.resolver';
import { UserSettingsEntity } from '../domain/user-settings.entity';

function resolver(saved: 'en' | 'es' | null) {
  const i18n = new I18nService({
    bundles: { en: {}, es: {} },
    defaultLocale: 'en',
    defaultTimeZone: 'UTC',
    onMissingKey: () => {},
  });
  const settings = UserSettingsEntity.create({
    id: 'user-1',
    props: { theme: 'system', locale: saved ?? 'en' },
  });
  const findOneById = vi.fn().mockResolvedValue(saved ? Some(settings) : None);
  return { findOneById, resolver: new LocaleResolver(i18n, { findOneById } as never) };
}

it.each([
  { saved: 'es', spoken: 'en', locale: 'es' },
  { saved: null, spoken: 'es', locale: 'es' },
  { saved: null, spoken: 'fr', locale: 'en' },
  { saved: null, spoken: null, locale: 'en' },
] as const)('writes in $locale to who saved $saved and spoke $spoken', async (given) => {
  const { resolver: subject } = resolver(given.saved);
  await expect(subject.resolve('user-1', given.spoken)).resolves.toBe(given.locale);
});

it('looks nothing up for somebody without an account', async () => {
  const { resolver: subject, findOneById } = resolver('en');
  await expect(subject.resolve(null, 'es')).resolves.toBe('es');
  expect(findOneById).not.toHaveBeenCalled();
});
