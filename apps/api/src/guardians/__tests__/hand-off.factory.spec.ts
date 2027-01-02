import type { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import { KeyedHashAdapter } from '../../locks/infrastructure/keyed-hash.adapter';
import { HAND_OFF, handOffUntil } from '../domain/hand-off.factory';

const config = { getOrThrow: () => 'a secret of this server' } as unknown as ConfigService;
const hashes = new KeyedHashAdapter(config);
const codeAt = (moment: string) =>
  hashes.sign(HAND_OFF, 'mum', handOffUntil(new Date(`2027-01-${moment}Z`)));

/** What lets a page that was put on a Home Screen in. */
describe('the code of a hand-off', () => {
  const code = codeAt('02T00:00:00.000');

  it('is one all day, and another the day after', () => {
    expect(codeAt('02T23:59:59.999')).toBe(code);
    expect(codeAt('03T00:00:00.000')).not.toBe(code);
  });

  it.each([
    ['good the moment it is made', '2027-01-02T00:00:00.000Z', 'mum'],
    ['good for somebody who waits four weeks', '2027-01-31T23:59:59.999Z', 'mum'],
    ['no longer good after thirty days', '2027-02-01T00:00:00.000Z', null],
  ])('is %s', (_, now, whose) => {
    expect(hashes.verify(HAND_OFF, code, new Date(now))).toBe(whose);
  });
});
