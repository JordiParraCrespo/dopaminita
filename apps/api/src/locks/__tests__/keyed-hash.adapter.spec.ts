import type { ConfigService } from '@nestjs/config';
import { describe, expect, it } from 'vitest';
import { KeyedHashAdapter } from '../infrastructure/keyed-hash.adapter';

/**
 * What stands between a copy of the database and somebody's PIN, and between
 * a link that was handed out and one that was made up.
 */
describe('KeyedHashAdapter', () => {
  const withSecret = (secret: string) =>
    new KeyedHashAdapter({ getOrThrow: () => secret } as unknown as ConfigService);
  const hashes = withSecret('a secret of this server');
  const now = new Date('2027-01-02T10:00:00Z');
  const later = new Date('2027-01-03T10:00:00Z');

  it('digests one value one way, for one purpose, on one server', () => {
    const digest = hashes.digest('pin', '4821');
    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(hashes.digest('pin', '4821')).toBe(digest);
    expect(hashes.digest('pin', '4822')).not.toBe(digest);
    expect(hashes.digest('link', '4821')).not.toBe(digest);
    expect(withSecret('another secret').digest('pin', '4821')).not.toBe(digest);
  });

  it('reads back what it signed until the date it gave', () => {
    const signed = hashes.sign('hand-off', 'guardian-1', later);
    expect(hashes.verify('hand-off', signed, now)).toBe('guardian-1');
    expect(hashes.verify('hand-off', signed, later)).toBeNull();
  });

  it('refuses what was changed, made for something else or signed elsewhere', () => {
    const signed = hashes.sign('hand-off', 'guardian-1', later);
    expect(hashes.verify('login', signed, now)).toBeNull();
    expect(withSecret('another secret').verify('hand-off', signed, now)).toBeNull();
    for (let index = 0; index < signed.length; index += 1) {
      const changed =
        signed.slice(0, index) + (signed[index] === 'A' ? 'B' : 'A') + signed.slice(index + 1);
      // The last character of base64url can carry bits nobody reads.
      if (index < signed.length - 1) expect(hashes.verify('hand-off', changed, now)).toBeNull();
    }
  });

  it.each(['', '.', '..', 'not a signature', 'a.b.c', `${'x'.repeat(400)}`])(
    'refuses %j without falling over',
    (signed) => {
      expect(hashes.verify('hand-off', signed, now)).toBeNull();
    },
  );
});
