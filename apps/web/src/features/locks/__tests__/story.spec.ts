import { type ActivityData, ActivityEntity } from '@dopaminita/frontend-consumer';
import { lockWords } from '@dopaminita/frontend-web';
import { ACTIVITY_TYPES, type ActivityType } from '@dopaminita/shared/constants/lock';
import en from '@dopaminita/translations/en';
import es from '@dopaminita/translations/es';
import i18next from 'i18next';
import { beforeAll, describe, expect, it } from 'vitest';
import { tellActivity } from '@/features/locks/lib/story';

const at = new Date('2027-01-02T10:00:00Z');
const i18n = i18next.createInstance();
beforeAll(() => i18n.init({ resources: { en: { translation: en }, es: { translation: es } } }));

const tell = (type: ActivityType, data: ActivityData = {}, locale = 'en') => {
  const t = i18n.getFixedT(locale);
  return tellActivity(new ActivityEntity('1', type, data, at), t, lockWords(t, locale));
};
const texts = (...args: Parameters<typeof tell>) => tell(...args).map(({ text }) => text);

const EVERYTHING: ActivityData = {
  kind: 'open',
  blocks: ['X', 'Instagram'],
  minutes: 30,
  reason: 'News',
  guardian: 'Mum',
  character: 'bruna',
  message: 'walk',
  device: 'Chrome on Mac',
};

describe('tellActivity', () => {
  const cases = ['en', 'es'].flatMap((locale) =>
    (['open', 'change'] as const).flatMap((kind) =>
      ACTIVITY_TYPES.map((type) => [locale, kind, type] as const),
    ),
  );

  it.each(cases)('has whole sentences in %s for %s %s', (locale, kind, type) => {
    const lines = tell(type, { ...EVERYTHING, kind }, locale);

    expect(lines.length).toBeGreaterThan(0);
    for (const { text } of lines) {
      expect(text).not.toMatch(/\{\{|\}\}|lock\.|undefined/);
    }
    // React draws them by id, so two lines of one thing cannot share it.
    expect(new Set(lines.map(({ id }) => id)).size).toBe(lines.length);
  });

  it('gives the owner their question and, apart, the reason', () => {
    expect(tell('request.created', { blocks: ['X'], minutes: 60, reason: 'News' })).toMatchObject([
      { from: 'me', text: 'Can I open X for 1 hour?' },
      { from: 'me', text: 'News' },
    ]);
    expect(texts('request.created', { blocks: ['X'], minutes: 15, reason: '' })).toHaveLength(1);
  });

  it('lets a guardian speak for themselves', () => {
    expect(
      tell('request.declined', { guardian: 'Nil', character: 'nil', message: 'walk' }),
    ).toEqual([
      {
        id: '1',
        at,
        from: 'guardian',
        text: 'Go for a walk and tell me about it.',
        guardian: { name: 'Nil', character: 'nil' },
      },
    ]);
  });

  it('still tells who it was when nobody wrote down their plush', () => {
    const [line] = tell('request.declined', { guardian: 'Nil', message: 'Call your sister' });
    expect(line).toMatchObject({ from: 'mascot', text: 'Nil: Call your sister' });
  });

  it('counts right when one thing opens and when several do', () => {
    const opened = (blocks: string[]) =>
      texts('request.opened', { guardian: 'Mum', blocks, minutes: 15 })[0];
    expect(opened(['X'])).toBe(
      'Mum’s PIN was right. X is open for 15 minutes, then I close it again.',
    );
    expect(opened(['X', 'Instagram'])).toBe(
      'Mum’s PIN was right. X and Instagram are open for 15 minutes, then I close them again.',
    );
  });

  it('answers the owner who locks something early', () => {
    expect(tell('request.closed', { blocks: ['X'] }).map(({ from }) => from)).toEqual([
      'me',
      'mascot',
    ]);
  });
});
