import { randomInt } from 'node:crypto';
import { LOCK_LIMITS } from '@dopaminita/shared';

/** A PIN to read out over the phone. Every digit is as likely as any other. */
export function createPin(): string {
  return randomInt(10 ** LOCK_LIMITS.PIN_LENGTH)
    .toString()
    .padStart(LOCK_LIMITS.PIN_LENGTH, '0');
}

/** When a PIN given at `now` stops working. */
export function pinEnd(now: Date): Date {
  return new Date(now.getTime() + LOCK_LIMITS.PIN_MINUTES * 60_000);
}

/** What the digest of a PIN is made from: it opens one request, for one guardian. */
export function pinText(requestId: string, guardianId: string, pin: string): string {
  return `${requestId}:${guardianId}:${pin}`;
}
