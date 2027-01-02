import type { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request, Response } from 'express';

export const GUARDIAN_COOKIE = 'dopaminita_guardian';

/** The longest Chrome keeps a cookie. Every visit starts it again. */
const MAX_AGE_MS = 400 * 24 * 60 * 60 * 1000;

/**
 * The cookie is sent to one guardian's routes and nowhere else, so a browser
 * that guards two people holds two cookies that never meet.
 */
function options(guardianId: string, secure: boolean): CookieOptions {
  return {
    path: `/api/v1/guardian/${guardianId}`,
    httpOnly: true,
    sameSite: 'lax',
    secure,
  };
}

export function setGuardianCookie(
  response: Response,
  { guardianId, token, secure }: { guardianId: string; token: string; secure: boolean },
): void {
  response.cookie(GUARDIAN_COOKIE, token, { ...options(guardianId, secure), maxAge: MAX_AGE_MS });
}

export function clearGuardianCookie(
  response: Response,
  { guardianId, secure }: { guardianId: string; secure: boolean },
): void {
  response.clearCookie(GUARDIAN_COOKIE, options(guardianId, secure));
}

export function readGuardianCookie(request: Request): string | null {
  for (const part of (request.headers.cookie ?? '').split(';')) {
    const [name, value] = part.trim().split('=', 2);
    if (name === GUARDIAN_COOKIE && value) return value;
  }
  return null;
}

const BROWSERS: readonly [RegExp, string][] = [
  [/Edg/, 'Edge'],
  [/SamsungBrowser/, 'Samsung Internet'],
  [/Firefox|FxiOS/, 'Firefox'],
  [/Chrome|CriOS/, 'Chrome'],
  [/Safari/, 'Safari'],
];
const MACHINES: readonly [RegExp, string][] = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/Macintosh/, 'Mac'],
  [/Windows/, 'Windows'],
  [/Linux|X11|CrOS/, 'Linux'],
];

/** `Safari (iPhone)`, for the owner to recognise whose browser accepted. */
export function browserLabel(userAgent: string | undefined): string {
  const find = (names: readonly [RegExp, string][]) =>
    names.find(([pattern]) => pattern.test(userAgent ?? ''))?.[1];
  const browser = find(BROWSERS);
  const machine = find(MACHINES);
  return browser && machine ? `${browser} (${machine})` : (browser ?? machine ?? '');
}

/** Whether cookies may only travel over HTTPS, read off the address the API is served at. */
export function servesHttps(config: ConfigService): boolean {
  return config.getOrThrow<string>('app.betterAuthUrl').startsWith('https://');
}
