/** Anything inside this window reads as "right now" rather than "0 minutes ago". */
const JUST_NOW_MS = 60_000;

const DIVISIONS: readonly (readonly [Intl.RelativeTimeFormatUnit, number])[] = [
  ['second', 60],
  ['minute', 60],
  ['hour', 24],
  ['day', 7],
  ['week', 4.34524],
  ['month', 12],
  ['year', Number.POSITIVE_INFINITY],
];

/**
 * "2 hours ago", in the reader's language.
 *
 * Returns `null` for anything within the last minute so the caller can say
 * "Active now" in its own words — a session list wants presence, not a
 * stopwatch.
 */
export function formatRelativeTime(date: Date, locale: string, now = new Date()): string | null {
  const elapsedMs = date.getTime() - now.getTime();
  if (Math.abs(elapsedMs) < JUST_NOW_MS) return null;

  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

  let amount = elapsedMs / 1000;
  for (const [unit, size] of DIVISIONS) {
    if (Math.abs(amount) < size) return formatter.format(Math.round(amount), unit);
    amount /= size;
  }

  // Unreachable: the last division has no ceiling.
  return formatter.format(Math.round(amount), 'year');
}
