import { Button, buttonVariants } from '@dopaminita/design-system-web';
import { Share } from '@dopaminita/design-system-web/icons';
import type { GivenPin } from '@dopaminita/frontend-consumer';
import {
  BrandIcon,
  hasShareSheet,
  shareText,
  useLockWords,
  whatsappLink,
} from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

/** The PIN, as large as it is read out over the phone. */
export function GivenPinCard({
  given: { pin, expiresAt },
  owner,
  isPending,
  onTakeBack,
}: {
  given: GivenPin;
  owner: string;
  isPending: boolean;
  onTakeBack: () => void;
}) {
  const { t } = useTranslation();
  const words = useLockWords();
  const message = t('guardianship.pin.shareText', { pin });

  return (
    <div className="flex flex-col items-center gap-5 text-center">
      <h2 className="text-lg font-semibold text-ink-900">
        {t('guardianship.pin.title', { owner })}
      </h2>
      <p
        role="status"
        aria-label={[...pin].join(' ')}
        className="flex gap-2.5 text-5xl font-semibold text-ink-900 tabular-nums"
      >
        {[...pin].map((digit, place) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: a digit has no identity but its place.
            key={place}
            className="flex h-20 w-16 items-center justify-center rounded-2xl bg-secondary"
          >
            {digit}
          </span>
        ))}
      </p>
      <p className="text-base leading-normal text-balance text-ink-600">
        {t('guardianship.pin.hint', { time: words.clock(expiresAt) })}
      </p>
      <div className="flex flex-wrap justify-center gap-2.5">
        {hasShareSheet() ? (
          <Button type="button" variant="blue" onClick={() => shareText(message)}>
            <Share />
            {t('guardianship.pin.share')}
          </Button>
        ) : (
          <a
            href={whatsappLink(message)}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: 'blue' })}
          >
            <BrandIcon brand="whatsapp" className="size-4.5" />
            {t('guardianship.pin.share')}
          </a>
        )}
        <Button type="button" variant="ghost" disabled={isPending} onClick={onTakeBack}>
          {t('guardianship.pin.takeBack')}
        </Button>
      </div>
    </div>
  );
}
