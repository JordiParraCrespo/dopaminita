import { describe, expect, it } from 'vitest';
import { formatRelativeTime } from '../format-date';

/**
 * Everything here resolves through `Intl`, so these tests deliberately avoid
 * asserting exact wording where the runtime's CLDR data decides it — a test
 * that pins "2 hours ago" breaks on a Node upgrade for no reason. What is
 * asserted is the arithmetic: which unit, and from which threshold.
 *
 * `now` is passed everywhere, so nothing here depends on the wall clock.
 */

const NOW = new Date('2026-06-15T14:30:00.000Z');
const ago = (ms: number) => new Date(NOW.getTime() - ms);

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe('formatRelativeTime', () => {
  it('returns null inside the just-now window so the caller can say "now"', () => {
    // A session list wants presence, not a stopwatch reading "0 minutes ago".
    expect(formatRelativeTime(ago(30 * SECOND), 'en', NOW)).toBeNull();
    expect(formatRelativeTime(NOW, 'en', NOW)).toBeNull();
  });

  it('returns null for a near-future timestamp too', () => {
    // Clock skew between the server and the browser routinely produces a
    // timestamp a few seconds ahead. "in 12 seconds" is a bug report.
    expect(formatRelativeTime(new Date(NOW.getTime() + 30 * SECOND), 'en', NOW)).toBeNull();
  });

  it('crosses out of the window at one minute', () => {
    expect(formatRelativeTime(ago(MINUTE), 'en', NOW)).not.toBeNull();
  });

  it.each([
    [2 * MINUTE, -2, 'minute'],
    [3 * HOUR, -3, 'hour'],
    [3 * DAY, -3, 'day'],
    [3 * 7 * DAY, -3, 'week'],
    [90 * DAY, -3, 'month'],
    [500 * DAY, -1, 'year'],
  ] as const)('reduces %ims to %i %s', (elapsed, value, unit) => {
    // Compared against `Intl`'s own output for the expected (value, unit)
    // pair rather than a literal string: what this function decides is which
    // division to stop at, and pinning "3 hours ago" would break on a CLDR
    // update that has nothing to do with the arithmetic.
    const expected = new Intl.RelativeTimeFormat('en', {
      numeric: 'auto',
    }).format(value, unit);

    expect(formatRelativeTime(ago(elapsed), 'en', NOW)).toBe(expected);
  });

  it('words a future time as future', () => {
    const future = new Date(NOW.getTime() + 3 * HOUR);

    expect(formatRelativeTime(future, 'en', NOW)).toMatch(/^in /);
  });

  it('words a past time as past', () => {
    expect(formatRelativeTime(ago(3 * HOUR), 'en', NOW)).toMatch(/ago$/);
  });

  it('translates with the locale', () => {
    expect(formatRelativeTime(ago(3 * HOUR), 'es', NOW)).not.toBe(
      formatRelativeTime(ago(3 * HOUR), 'en', NOW),
    );
  });
});
