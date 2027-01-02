import { Button } from '@dopaminita/design-system-web';
import { useTranslation } from 'react-i18next';
import { countdown } from '../lib/lock-words';

/** Reminds the guardians, and says when it may be done again. */
export function NudgeButton({
  nextNudgeAt,
  now,
  isPending,
  onNudge,
}: {
  nextNudgeAt: Date | null;
  now: Date;
  isPending: boolean;
  onNudge: () => void;
}) {
  const { t } = useTranslation();
  const wait = nextNudgeAt ? Number(nextNudgeAt) - Number(now) : 0;

  return (
    <Button
      type="button"
      variant="secondary"
      disabled={isPending || wait > 0}
      onClick={onNudge}
      className="tabular-nums"
    >
      {wait > 0 ? t('lock.request.nudgeWait', { time: countdown(wait) }) : t('lock.request.nudge')}
    </Button>
  );
}
