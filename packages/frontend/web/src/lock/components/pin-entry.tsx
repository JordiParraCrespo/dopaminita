import { PinInput } from '@dopaminita/design-system-web';
import { LOCK_LIMITS } from '@dopaminita/shared/constants/lock';
import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLockWords } from '../hooks/use-lock-words';

/** Where the PIN goes in. It is tried the moment its last number is typed. */
export function PinEntry({
  names,
  until,
  problem,
  isPending,
  onTry,
}: {
  /** Who has one to give. */
  names: readonly string[];
  until: Date;
  /** What was wrong with the last one tried here. Already translated. */
  problem: string | null;
  isPending: boolean;
  /** Rejects when it was not the PIN. */
  onTry: (pin: string) => Promise<unknown>;
}) {
  const { t } = useTranslation();
  const words = useLockWords();
  const id = useId();
  const [pin, setPin] = useState('');
  const [misses, setMisses] = useState(0);

  const tryPin = async (whole: string) => {
    try {
      await onTry(whole);
    } catch {
      setPin('');
      setMisses((count) => count + 1);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <label htmlFor={id} className="text-md font-semibold text-ink-900">
        {t('lock.request.pinTitle', { names: words.any(names) })}
      </label>
      <PinInput
        id={id}
        length={LOCK_LIMITS.PIN_LENGTH}
        value={pin}
        onValueChange={setPin}
        onComplete={tryPin}
        misses={misses}
        readOnly={isPending}
        autoFocus
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="text-sm leading-normal text-ink-600">
        {problem && misses > 0 ? (
          <span role="alert" className="text-status-ended">
            {problem}
          </span>
        ) : (
          t('lock.request.pinHint', { time: words.clock(until) })
        )}
      </p>
    </div>
  );
}
