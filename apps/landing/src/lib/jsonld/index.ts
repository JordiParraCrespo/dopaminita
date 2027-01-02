import { getRelativeLocaleUrl } from 'astro:i18n';
import type {
  FAQPage,
  Organization,
  SoftwareApplication,
  Thing,
  WebPage,
  WebSite,
} from 'schema-dts';
import { links } from '@/config/links';
import { type Locale, siteConfig } from '@/config/site';
import { wordsOf } from '@/i18n';
import { absoluteUrl } from '@/lib/url';

/** The name each piece has in the graph, so that the others can point at it. */
const entityId = (name: string) => absoluteUrl(`/#${name}`);

const organization = (): Organization => ({
  '@type': 'Organization',
  '@id': entityId('organization'),
  name: siteConfig.name,
  url: absoluteUrl('/'),
  logo: { '@type': 'ImageObject', url: absoluteUrl(siteConfig.icon) },
});

const website = (): WebSite => ({
  '@type': 'WebSite',
  '@id': entityId('website'),
  name: siteConfig.name,
  url: absoluteUrl('/'),
  inLanguage: [...siteConfig.locales],
  publisher: { '@id': entityId('organization') },
});

const webPage = (locale: Locale): WebPage => {
  const { meta } = wordsOf(locale).copy;
  const url = absoluteUrl(getRelativeLocaleUrl(locale));
  return {
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    name: meta.title,
    description: meta.description,
    url,
    inLanguage: locale,
    isPartOf: { '@id': entityId('website') },
    about: { '@id': entityId('app') },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: absoluteUrl(siteConfig.ogImage[locale]),
    },
  };
};

const app = (locale: Locale): SoftwareApplication => {
  const installUrl = [links.iphone, links.chrome].filter((link) => link !== null);
  return {
    '@type': 'SoftwareApplication',
    '@id': entityId('app'),
    name: siteConfig.name,
    description: wordsOf(locale).copy.meta.description,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'iOS 26, Chrome',
    publisher: { '@id': entityId('organization') },
    ...(installUrl.length > 0 && { installUrl }),
  };
};

const questions = (locale: Locale): FAQPage => ({
  '@type': 'FAQPage',
  '@id': `${absoluteUrl(getRelativeLocaleUrl(locale))}#questions`,
  inLanguage: locale,
  mainEntity: Object.values(wordsOf(locale).copy.questions.items).map(({ question, answer }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
});

/** What every page says about whose it is. */
export const siteSchemas = (): Thing[] => [organization(), website()];

export const landingSchemas = (locale: Locale): Thing[] => [
  webPage(locale),
  app(locale),
  questions(locale),
];
