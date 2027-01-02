import {
  Alert,
  AlertDescription,
  ToggleGroup,
  ToggleGroupItem,
} from '@dopaminita/design-system-web';
import { useUpdateUserSettings } from '@dopaminita/frontend-core/react';
import {
  RowControl,
  RowMeta,
  SectionCard,
  SectionHead,
  SectionRow,
  useErrorMessage,
  useLocale,
  useTheme,
} from '@dopaminita/frontend-web';
import { LOCALES, type Locale, THEMES, type Theme } from '@dopaminita/shared/schemas/profile';
import { useTranslation } from 'react-i18next';

/**
 * How everything looks and reads. A change shows here at once, saved or not:
 * this browser keeps what was chosen on it, and what the server has is only
 * where the next device starts.
 */
export function PreferencesSection() {
  const { t, i18n } = useTranslation();
  const resolveError = useErrorMessage();
  const update = useUpdateUserSettings();
  const { choice, setTheme } = useTheme();
  const shown = useLocale();
  const locale = LOCALES.find((it) => shown.startsWith(it)) ?? LOCALES[0];

  return (
    <>
      <SectionHead
        title={t('settings.sections.preferences')}
        sub={t('settings.preferences.description')}
      />
      <SectionCard>
        <SectionRow className="flex-wrap">
          <RowMeta name={t('settings.preferences.theme')} />
          <RowControl>
            <ToggleGroup
              aria-label={t('settings.preferences.theme')}
              value={[choice]}
              onValueChange={([theme]) => {
                if (!theme) return;
                setTheme(theme as Theme);
                update.mutate({ theme: theme as Theme });
              }}
            >
              {THEMES.map((theme) => (
                <ToggleGroupItem key={theme} value={theme}>
                  {t(`settings.preferences.themes.${theme}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </RowControl>
        </SectionRow>
        <SectionRow className="flex-wrap">
          <RowMeta name={t('settings.preferences.language')} />
          <RowControl>
            <ToggleGroup
              aria-label={t('settings.preferences.language')}
              value={[locale]}
              onValueChange={([next]) => {
                if (!next) return;
                void i18n.changeLanguage(next);
                update.mutate({ locale: next as Locale });
              }}
            >
              {LOCALES.map((it) => (
                <ToggleGroupItem key={it} value={it}>
                  {t(`language.${it}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </RowControl>
        </SectionRow>
      </SectionCard>
      {update.error ? (
        <Alert variant="destructive" className="mt-6">
          <AlertDescription>{resolveError(update.error).message}</AlertDescription>
        </Alert>
      ) : null}
    </>
  );
}
