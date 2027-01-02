import { createHash, randomBytes } from 'node:crypto';

export interface Secret {
  /** What the holder keeps. It is never stored. */
  token: string;
  /** What the table keeps. */
  hash: string;
}

export function hashSecret(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** 256 random bits for a link or a cookie, with the digest to find it by. */
export function createSecret(): Secret {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: hashSecret(token) };
}
