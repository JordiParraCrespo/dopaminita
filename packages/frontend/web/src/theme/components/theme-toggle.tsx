import { IconButton } from '@dopaminita/design-system-web';
import { Moon, Sun } from '@dopaminita/design-system-web/icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from './theme-provider';

/** The other theme, one tap away. */
export function ThemeToggle({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const Icon = theme === 'dark' ? Sun : Moon;

  return (
    <IconButton
      type="button"
      aria-label={t('theme.toggle')}
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      className={className}
    >
      <Icon className="size-5" />
    </IconButton>
  );
}
