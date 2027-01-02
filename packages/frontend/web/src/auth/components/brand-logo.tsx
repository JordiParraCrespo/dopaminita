import { BrandMark, cn } from '@dopaminita/design-system-web';
import { useTranslation } from 'react-i18next';

/** Mark plus name. */
export function BrandLogo({ className }: { className?: string }) {
  const { t } = useTranslation();

  return (
    <div className={cn('flex items-center gap-2', className)}>
      <BrandMark size={26} className="shrink-0 text-accent-pink" />
      <span className="text-md font-semibold text-ink-900">{t('common.appName')}</span>
    </div>
  );
}
