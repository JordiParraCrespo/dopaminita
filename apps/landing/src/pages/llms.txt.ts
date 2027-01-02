import { getRelativeLocaleUrl } from 'astro:i18n';
import type { APIRoute } from 'astro';
import { siteConfig } from '@/config/site';
import { wordsOf } from '@/i18n';
import { absoluteUrl } from '@/lib/url';

/** The page for a machine that reads (https://llmstxt.org), in the words people see. */
export const GET: APIRoute = () => {
  const { copy } = wordsOf(siteConfig.defaultLocale);
  const pages = siteConfig.locales.map((locale) => {
    const { meta } = wordsOf(locale).copy;
    return `- [${meta.title}](${absoluteUrl(getRelativeLocaleUrl(locale))}): ${meta.description}`;
  });
  const steps = Object.values(copy.how.steps).map(({ title, body }) => `- ${title}: ${body}`);
  const questions = Object.values(copy.questions.items).flatMap(({ question, answer }) => [
    `### ${question}`,
    '',
    answer,
    '',
  ]);
  const lines = [
    `# ${siteConfig.name}`,
    '',
    `> ${copy.meta.description}`,
    '',
    '## Pages',
    '',
    ...pages,
    '',
    `## ${copy.nav.how}`,
    '',
    ...steps,
    '',
    `## ${copy.privacy.title}`,
    '',
    copy.privacy.body,
    '',
    `## ${copy.questions.title}`,
    '',
    ...questions,
  ];
  return new Response(lines.join('\n'), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
};
