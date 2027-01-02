import { Button, buttonVariants, Input } from '@dopaminita/design-system-web';
import { Share } from '@dopaminita/design-system-web/icons';
import {
  BrandIcon,
  CopyButton,
  hasShareSheet,
  shareText,
  whatsappLink,
} from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

/** The link that makes somebody a guardian, and the ways to send it. It is shown this once. */
export function InviteShare({
  url,
  message,
  onDone,
}: {
  url: string;
  /** What is written with it. */
  message: string;
  onDone: () => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Input
          readOnly
          value={url}
          aria-label={t('lock.guardians.link.copy')}
          onFocus={(event) => event.target.select()}
        />
        <CopyButton value={url} label={t('lock.guardians.link.copy')} />
      </div>
      <p className="text-sm leading-normal text-ink-600">{t('lock.guardians.link.warning')}</p>
      <div className="flex flex-col gap-2.5">
        <a
          href={whatsappLink(message)}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: 'blue', size: 'lg' })}
        >
          <BrandIcon brand="whatsapp" className="size-5" />
          {t('lock.guardians.link.whatsapp')}
        </a>
        {hasShareSheet() ? (
          <Button type="button" variant="secondary" size="lg" onClick={() => shareText(message)}>
            <Share />
            {t('lock.guardians.link.share')}
          </Button>
        ) : null}
        <Button type="button" variant="ghost" size="lg" onClick={onDone}>
          {t('lock.guardians.link.done')}
        </Button>
      </div>
    </div>
  );
}
