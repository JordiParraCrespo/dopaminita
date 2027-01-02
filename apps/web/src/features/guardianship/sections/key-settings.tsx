import {
  Alert,
  AlertDescription,
  Button,
  ToggleGroup,
  ToggleGroupItem,
} from '@dopaminita/design-system-web';
import type { GuardianshipEntity } from '@dopaminita/frontend-consumer';
import { useEmailNewLink, useUpdateGuardianship } from '@dopaminita/frontend-consumer/react';
import {
  GroupHeading,
  RowControl,
  RowMeta,
  SectionCard,
  SectionRow,
  useErrorMessage,
} from '@dopaminita/frontend-web';
import { LOCALES } from '@dopaminita/shared/schemas/profile';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ResignDialog } from '@/features/guardianship/dialogs/resign';

/** What a guardian decides about their own key. */
export function KeySettings({
  page: { guardian, ownerName: owner },
  onResigned,
}: {
  page: GuardianshipEntity;
  onResigned: () => void;
}) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const update = useUpdateGuardianship(guardian.id);
  const newLink = useEmailNewLink();
  const [isLeaving, setLeaving] = useState(false);
  const failure = update.error ?? newLink.error;

  return (
    <section>
      <GroupHeading>{t('guardianship.settings.title')}</GroupHeading>
      <SectionCard>
        <SectionRow className="flex-wrap">
          <RowMeta name={t('guardianship.settings.language')} />
          <ToggleGroup
            aria-label={t('guardianship.settings.language')}
            disabled={update.isPending}
            value={[guardian.locale]}
            onValueChange={([value]) => {
              const locale = LOCALES.find((it) => it === value);
              if (locale) update.mutate({ locale });
            }}
          >
            {LOCALES.map((locale) => (
              <ToggleGroupItem key={locale} value={locale}>
                {t(`language.${locale}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </SectionRow>
        <SectionRow className="flex-wrap">
          <RowMeta
            name={t('guardianship.settings.another')}
            description={
              newLink.isSuccess
                ? t('guardianship.settings.anotherSent')
                : t('guardianship.settings.anotherBody', { owner })
            }
            className="basis-48"
          />
          {guardian.email && !newLink.isSuccess ? (
            <RowControl>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={newLink.isPending}
                onClick={() => newLink.mutate(guardian.id)}
              >
                {t('guardianship.settings.anotherSend')}
              </Button>
            </RowControl>
          ) : null}
        </SectionRow>
        <SectionRow>
          <RowMeta name={t('guardianship.settings.resign')} />
          <RowControl>
            <Button type="button" variant="destructive" size="sm" onClick={() => setLeaving(true)}>
              {t('guardianship.settings.resignConfirm')}
            </Button>
          </RowControl>
        </SectionRow>
      </SectionCard>
      {failure ? (
        <Alert variant="destructive" className="mt-2.5">
          <AlertDescription>{resolveError(failure, t('common.error')).message}</AlertDescription>
        </Alert>
      ) : null}
      {isLeaving ? (
        <ResignDialog
          guardianId={guardian.id}
          owner={owner}
          onResigned={onResigned}
          onClose={() => setLeaving(false)}
        />
      ) : null}
    </section>
  );
}
