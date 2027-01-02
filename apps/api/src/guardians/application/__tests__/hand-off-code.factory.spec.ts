import type { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import { KeyedHashAdapter } from '../../../locks/infrastructure/keyed-hash.adapter';
import { isHandOffFor, signHandOff } from '../hand-off-code.factory';

const hashes = new KeyedHashAdapter({
  getOrThrow: () => 'a secret of this server',
} as unknown as ConfigService);
const at = (text: string) => new Date(text);
const morning = at('2027-01-02T00:00:00.000Z');
const night = at('2027-01-02T23:59:59.999Z');

/** What lets a page that was put on a Home Screen in. */
describe('the code of a hand-off', () => {
  const code = signHandOff(hashes, 'mum', morning);

  it('is one all day, and another the day after', () => {
    expect(signHandOff(hashes, 'mum', night)).toBe(code);
    expect(signHandOff(hashes, 'mum', at('2027-01-03T00:00:00.000Z'))).not.toBe(code);
  });

  it.each([
    ['the moment it is made', '2027-01-02T00:00:00.000Z', true],
    ['29 days later', '2027-01-31T23:59:59.999Z', true],
    ['after 30', '2027-02-01T00:00:00.000Z', false],
  ])('is good or not %s', (_, now, isGood) => {
    expect(isHandOffFor(hashes, { guardianId: 'mum', code, now: at(now) })).toBe(isGood);
  });

  it('is for one guardian', () => {
    expect(isHandOffFor(hashes, { guardianId: 'nil', code, now: night })).toBe(false);
  });

  it.each(['', 'made up', `${code}x`, code.slice(0, -4)])('refuses %j', (bad) => {
    expect(isHandOffFor(hashes, { guardianId: 'mum', code: bad, now: night })).toBe(false);
  });
});
