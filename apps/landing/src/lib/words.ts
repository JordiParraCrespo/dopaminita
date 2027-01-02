import en from '@dopaminita/translations/en/landing.json';
import es from '@dopaminita/translations/es/landing.json';

export const LANGUAGES = ['en', 'es'] as const;
export type Language = (typeof LANGUAGES)[number];

// The English words are the shape the others have to have.
const words: Record<Language, typeof en> = { en, es };

/** The page in each language, and what the language calls itself. */
export const PAGES: Record<Language, { path: string; name: string }> = {
  en: { path: '/', name: 'English' },
  es: { path: '/es/', name: 'Español' },
};

/** What a page says, by the language Astro read in its address. */
export function wordsOf(locale: string | undefined) {
  const language: Language = locale === 'es' ? 'es' : 'en';
  return { language, copy: words[language] };
}
