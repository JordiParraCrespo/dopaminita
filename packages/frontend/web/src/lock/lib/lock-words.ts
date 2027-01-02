import type { TFunction } from 'i18next';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** `12:34`, or `1:02:03` once it is longer than an hour. Never below zero. */
export function countdown(milliseconds: number): string {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const two = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours > 0
    ? `${hours}:${two(minutes)}:${two(seconds % 60)}`
    : `${minutes}:${two(seconds % 60)}`;
}

/** The sentences every screen about a lock builds the same way, in the reader's language. */
export function lockWords(t: TFunction, locale: string) {
  const all = new Intl.ListFormat(locale, { type: 'conjunction' });
  const any = new Intl.ListFormat(locale, { type: 'disjunction' });
  const clock = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit' });
  const day = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' });

  const span = (minutes: number) =>
    minutes % 60 === 0 && minutes > 0
      ? t('lock.time.hours', { count: minutes / 60 })
      : t('lock.time.minutes', { count: minutes });

  return {
    /** "X and Instagram" */
    all: (names: readonly string[]) => all.format(names),
    /** "Ana or Bruna" */
    any: (names: readonly string[]) => any.format(names),
    /** "30 minutes", "1 hour" */
    span,
    /** A long wait, told in the unit it is felt in: "23 hours", "12 minutes". */
    wait: (milliseconds: number) => {
      const left = Math.max(MINUTE, milliseconds);
      return left > HOUR
        ? t('lock.time.hours', { count: Math.ceil(left / HOUR) })
        : t('lock.time.minutes', { count: Math.ceil(left / MINUTE) });
    },
    /** "18:42" */
    clock: (date: Date) => clock.format(date),
    /** "9 January" */
    day: (date: Date) => day.format(date),
  };
}

export type LockWords = ReturnType<typeof lockWords>;
