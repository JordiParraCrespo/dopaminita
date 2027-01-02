import { useTranslation } from 'react-i18next';
import { LegalPage } from '@/features/public/components/legal-page';

const SECTIONS = [
  'what',
  'choice',
  'own',
  'account',
  'guardians',
  'manners',
  'promises',
  'liability',
  'end',
  'law',
  'changes',
] as const;

export function TermsScreen() {
  const { t } = useTranslation();

  return (
    <LegalPage
      title={t('public.terms.title')}
      summary={t('public.terms.summary')}
      sections={SECTIONS.map((key) => ({
        key,
        title: t(`public.terms.sections.${key}.title`),
        body: t(`public.terms.sections.${key}.body`),
      }))}
    />
  );
}
