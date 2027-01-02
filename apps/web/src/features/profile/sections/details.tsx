import { Button } from '@dopaminita/design-system-web';
import { useMyProfile, useUpdateMyProfile } from '@dopaminita/frontend-consumer/react';
import {
  GroupHeading,
  LoadFailed,
  RowControl,
  RowMeta,
  SectionCard,
  SectionHead,
  SectionRow,
  useErrorMessage,
} from '@dopaminita/frontend-web';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PaneSkeleton } from '@/features/profile/components/pane-skeleton';
import { DeleteAccountDialog } from '@/features/profile/dialogs/delete-account';
import { DetailsForm, toDetailsFormValues } from '@/features/profile/forms/details-form';

/** Who the owner is, and the way to stop being anyone here. */
export function DetailsSection() {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const { data: profile, error, isPending, isFetching, refetch } = useMyProfile();
  const update = useUpdateMyProfile();
  const [isLeaving, setLeaving] = useState(false);

  if (isPending) return <PaneSkeleton />;
  if (!profile) return <LoadFailed error={error} isRetrying={isFetching} onRetry={refetch} />;

  return (
    <>
      <SectionHead title={t('settings.sections.profile')} sub={t('settings.profile.description')} />
      <DetailsForm
        values={toDetailsFormValues(profile)}
        email={profile.email}
        isPending={update.isPending}
        problem={update.error ? resolveError(update.error).message : null}
        onSubmit={async (changes) => toDetailsFormValues(await update.mutateAsync(changes))}
      />
      <GroupHeading className="mt-8">{t('settings.account.title')}</GroupHeading>
      <SectionCard>
        <SectionRow className="flex-wrap">
          <RowMeta
            name={t('settings.account.delete')}
            description={t('settings.account.deleteDescription')}
            className="basis-48"
          />
          <RowControl>
            <Button type="button" variant="destructive" onClick={() => setLeaving(true)}>
              {t('settings.account.deleteConfirm')}
            </Button>
          </RowControl>
        </SectionRow>
      </SectionCard>
      {isLeaving ? <DeleteAccountDialog onClose={() => setLeaving(false)} /> : null}
    </>
  );
}
