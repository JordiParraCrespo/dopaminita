import en from '@dopaminita/translations/en';
import es from '@dopaminita/translations/es';
import i18next, { type TFunction } from 'i18next';
import { beforeAll, describe, expect, it } from 'vitest';
import { countdown, lockWords } from './lock-words';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const t: Record<string, TFunction> = {};
beforeAll(async () => {
  const i18n = i18next.createInstance();
  await i18n.init({ resources: { en: { translation: en }, es: { translation: es } } });
  t.en = i18n.getFixedT('en');
  t.es = i18n.getFixedT('es');
});

describe('countdown', () => {
  it.each([
    [0, '0:00'],
    [-5_000, '0:00'],
    [1, '0:01'],
    [59_001, '1:00'],
    [15 * MINUTE, '15:00'],
    [HOUR - 1, '1:00:00'],
    [HOUR + 2 * MINUTE + 3_000, '1:02:03'],
  ])('reads %i ms as %s', (milliseconds, shown) => {
    expect(countdown(milliseconds)).toBe(shown);
  });
});

describe('lockWords', () => {
  it('joins names the way each language does', () => {
    const english = lockWords(t.en, 'en-US');
    const spanish = lockWords(t.es, 'es-ES');

    expect(english.all([])).toBe('');
    expect(english.all(['X'])).toBe('X');
    expect(english.all(['X', 'Instagram'])).toBe('X and Instagram');
    expect(english.any(['Mum', 'Nil', 'Zoe'])).toBe('Mum, Nil, or Zoe');
    // "y" turns into "e" before an "i", and "o" into "u" before an "o".
    expect(spanish.all(['X', 'Instagram'])).toBe('X e Instagram');
    expect(spanish.any(['Mar', 'Oriol'])).toBe('Mar u Oriol');
  });

  it.each([
    ['en', 15, '15 minutes'],
    ['en', 1, '1 minute'],
    ['en', 60, '1 hour'],
    ['en', 120, '2 hours'],
    ['en', 90, '90 minutes'],
    ['es', 30, '30 minutos'],
    ['es', 60, '1 hora'],
  ])('says in %s how long %i minutes are', (locale, minutes, said) => {
    expect(lockWords(t[locale], locale).span(minutes)).toBe(said);
  });

  it.each([
    [24 * HOUR, '24 hours'],
    [HOUR + 1, '2 hours'],
    [HOUR, '60 minutes'],
    [30_000, '1 minute'],
    // A wait that is over by a hair must not read "0 minutes" until the next tick.
    [-HOUR, '1 minute'],
  ])('tells a wait of %i ms as %s', (milliseconds, said) => {
    expect(lockWords(t.en, 'en').wait(milliseconds)).toBe(said);
  });
});
