import { useTranslation } from 'react-i18next';
import { LegalPage } from '@/features/public/components/legal-page';

const SECTIONS = [
  'who',
  'you',
  'iphone',
  'chrome',
  'guardians',
  'seen',
  'helpers',
  'cookies',
  'why',
  'time',
  'rights',
  'changes',
] as const;

export function PrivacyScreen() {
  const { t } = useTranslation();

  return (
    <LegalPage
      title={t('public.privacy.title')}
      summary={t('public.privacy.summary')}
      sections={SECTIONS.map((key) => ({
        key,
        title: t(`public.privacy.sections.${key}.title`),
        body: t(`public.privacy.sections.${key}.body`),
      }))}
    />
  );
}
