import { LOCALES, type Locale } from '@dopaminita/shared';

/** The first language of an `Accept-Language` header that we write in. */
export function spokenLocale(header: string | null | undefined): Locale | undefined {
  for (const part of header?.split(',') ?? []) {
    const language = part.split(/[;-]/, 1)[0].trim().toLowerCase();
    const locale = LOCALES.find((it) => it === language);
    if (locale) return locale;
  }
  return undefined;
}
