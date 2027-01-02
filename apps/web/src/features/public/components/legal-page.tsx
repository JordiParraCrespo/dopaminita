import { BrandLogo, LanguageSwitcher } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

const CONTACT = import.meta.env.VITE_CONTACT_EMAIL;

/** A text that says what somebody agrees to: a summary, then short sections. */
export function LegalPage({
  title,
  summary,
  sections,
}: {
  title: string;
  summary: string;
  /** A blank line in a body starts a paragraph. */
  sections: readonly { key: string; title: string; body: string }[];
}) {
  const { t } = useTranslation();

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-6">
      <header className="flex items-center justify-between py-5">
        <a href="/" aria-label={t('common.appName')}>
          <BrandLogo />
        </a>
        <LanguageSwitcher />
      </header>
      <main className="flex-1 pt-12 pb-20">
        <h1 className="text-4xl font-semibold text-ink-900">{title}</h1>
        <p className="mt-4 text-lg leading-normal text-pretty text-ink-600">{summary}</p>
        {sections.map((section) => (
          <section key={section.key} className="mt-10">
            <h2 className="text-lg font-semibold text-ink-900">{section.title}</h2>
            {section.body.split('\n\n').map((paragraph) => (
              <p key={paragraph} className="mt-2.5 text-base leading-relaxed text-ink-600">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </main>
      <footer className="flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-border-subtle py-7 text-sm text-ink-600">
        <p>{t('public.updated')}</p>
        {CONTACT ? (
          <a href={`mailto:${CONTACT}`} className="transition-colors hover:text-ink-900">
            {t('public.footer.contact', { email: CONTACT })}
          </a>
        ) : null}
      </footer>
    </div>
  );
}
