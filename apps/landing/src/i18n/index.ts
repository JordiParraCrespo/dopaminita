import en from '@dopaminita/translations/en/landing.json';
import es from '@dopaminita/translations/es/landing.json';
import { type Locale, siteConfig } from '@/config/site';

// The English words are the shape the others have to have.
const words: Record<Locale, typeof en> = { en, es };

/** What a page says, by the language Astro read in its address. */
export function wordsOf(locale: string | undefined) {
  const language = siteConfig.locales.find((one) => one === locale) ?? siteConfig.defaultLocale;
  return { language, copy: words[language] };
}

/** The `[lang]` routes: every language but the one at the root. */
export const otherLocalePaths = () =>
  siteConfig.locales
    .filter((lang) => lang !== siteConfig.defaultLocale)
    .map((lang) => ({ params: { lang } }));
