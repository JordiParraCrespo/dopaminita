import { cn } from '@dopaminita/design-system-web';
import { Check } from '@dopaminita/design-system-web/icons';
import {
  checkPassword,
  meetsPasswordRequirements,
  type PasswordRule,
} from '@dopaminita/frontend-core';
import { useTranslation } from 'react-i18next';

export { checkPassword, meetsPasswordRequirements as meetsRequirements, type PasswordRule };

/** What a password still needs, ticked off as it is typed. */
export function PasswordRequirements({
  results,
  rules,
  className,
}: {
  results: Record<PasswordRule, boolean>;
  rules: readonly PasswordRule[];
  className?: string;
}) {
  const { t } = useTranslation();

  return (
    <ul className={cn('flex list-none flex-col gap-2 p-0', className)}>
      {rules.map((rule) => (
        <li
          key={rule}
          className={cn(
            'flex items-center gap-2 text-sm transition-colors',
            results[rule] ? 'text-ink-900' : 'text-ink-400',
          )}
        >
          <Check
            aria-hidden="true"
            className={cn(
              'size-4 shrink-0 transition-colors',
              results[rule] ? 'text-status-active' : 'text-track-off',
            )}
          />
          {t(`auth.passwordRules.${rule}`)}
        </li>
      ))}
    </ul>
  );
}
