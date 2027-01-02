import { cn, IconButton, Input } from '@dopaminita/design-system-web';
import { Eye, EyeOff } from '@dopaminita/design-system-web/icons';
import { type ComponentProps, useState } from 'react';
import { useTranslation } from 'react-i18next';

/** A password that can be read back while it is typed. */
export function PasswordInput({
  className,
  ...props
}: Omit<ComponentProps<'input'>, 'type' | 'size'>) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className={cn('pr-12', className)} />
      <IconButton
        type="button"
        size="sm"
        aria-label={visible ? t('auth.hidePassword') : t('auth.showPassword')}
        onClick={() => setVisible((shown) => !shown)}
        className="absolute top-1/2 right-1.5 -translate-y-1/2"
      >
        <Icon className="size-4.5 text-ink-600" />
      </IconButton>
    </div>
  );
}
