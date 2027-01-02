import { ActivityEntity } from '@dopaminita/frontend-consumer';
import { lockWords } from '@dopaminita/frontend-web';
import { ACTIVITY_TYPES } from '@dopaminita/shared/constants/lock';
import en from '@dopaminita/translations/en';
import es from '@dopaminita/translations/es';
import i18next from 'i18next';
import { beforeAll, expect, it } from 'vitest';
import { tellHistory } from '@/features/guardianship/lib/history';

const i18n = i18next.createInstance();
beforeAll(() => i18n.init({ resources: { en: { translation: en }, es: { translation: es } } }));

const cases = ['en', 'es'].flatMap((locale) =>
  (['open', 'change'] as const).flatMap((kind) =>
    ACTIVITY_TYPES.map((type) => [locale, kind, type] as const),
  ),
);

it.each(cases)('tells a guardian in %s about %s %s, without a hole in it', (locale, kind, type) => {
  const t = i18n.getFixedT(locale);
  const data = { kind, blocks: ['X', 'Instagram'], minutes: 30, guardian: 'Mum', device: 'Chrome' };
  const text = tellHistory(
    new ActivityEntity('1', type, data, new Date()),
    'Jordi',
    t,
    lockWords(t, locale),
  );

  expect(text).not.toMatch(/\{\{|\}\}|guardianship\.|undefined/);
  // It is read by somebody else than the owner, so "you" would be the reader.
  expect(text).not.toMatch(/\b(you|your|tu|tus)\b/i);
});
