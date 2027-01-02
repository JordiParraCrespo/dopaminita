/** What the site is, for its head, its structured data, its manifest and the robots. */
export const siteConfig = {
  name: 'Dopaminita',
  defaultLocale: 'en',
  locales: ['en', 'es'],
  /** What each language calls itself. */
  languageName: { en: 'English', es: 'Español' },
  /** The way Open Graph writes a language. */
  ogLocale: { en: 'en_US', es: 'es_ES' },
  ogImage: { en: '/og-en.jpg', es: '/og-es.jpg' },
  icon: '/icon-192.png',
  themeColor: { light: '#ffffff', dark: '#181819' },
} as const;

export type Locale = (typeof siteConfig.locales)[number];
