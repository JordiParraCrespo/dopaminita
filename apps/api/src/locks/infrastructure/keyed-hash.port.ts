/**
 * Digests and signatures only this server can make. A PIN is four digits, so a
 * plain hash of one is undone by trying ten thousand; keyed, the table alone
 * says nothing.
 */
export interface KeyedHashPort {
  /** A hex digest of `value` that holds for `purpose` and no other. */
  digest(purpose: string, value: string): string;
  /** `value` with a signature and a date, for a link that has to come back unchanged. */
  sign(purpose: string, value: string, expiresAt: Date): string;
  /** The value inside a signed text that is intact and still good, or null. */
  verify(purpose: string, signed: string, now: Date): string | null;
}
