import { KeyRound } from '@dopaminita/design-system-web/icons';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';

/** Asking for more while something is open already: one line, until it is wanted. */
export function AskButton({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const [isAsking, setAsking] = useState(false);

  if (isAsking) return children;
  return (
    <button
      type="button"
      onClick={() => setAsking(true)}
      className="flex h-12 w-full items-center gap-3 rounded-full bg-secondary px-5 text-left text-base text-ink-600 transition-colors hover:bg-accent"
    >
      <KeyRound className="size-5" aria-hidden="true" />
      {t('lock.ask.button')}
    </button>
  );
}
