import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  IconButton,
} from '@dopaminita/design-system-web';
import { Languages } from '@dopaminita/design-system-web/icons';
import { locales } from '@dopaminita/translations/locales';
import { useTranslation } from 'react-i18next';

/** The language of this page, for somebody without an account to keep it in. */
export function LanguageSwitcher({ className }: { className?: string }) {
  const { t, i18n } = useTranslation();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<IconButton className={className} aria-label={t('language.label')} />}
      >
        <Languages className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={i18n.resolvedLanguage ?? i18n.language}
          onValueChange={(locale) => void i18n.changeLanguage(locale)}
        >
          {locales.map((locale) => (
            <DropdownMenuRadioItem key={locale} value={locale}>
              {t(`language.${locale}`)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
