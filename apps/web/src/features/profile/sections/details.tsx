import { Alert, AlertDescription } from '@dopaminita/design-system-web';
import type { ProfileEntity } from '@dopaminita/frontend-consumer';
import { useUpdateMyProfile } from '@dopaminita/frontend-consumer/react';
import { SectionHead, useErrorMessage } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { DetailsForm, toDetailsFormValues } from '@/features/profile/forms/details-form';

export function DetailsSection({ profile }: { profile: ProfileEntity }) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const update = useUpdateMyProfile();

  return (
    <>
      <SectionHead title={t('profile.details.title')} sub={t('profile.details.description')} />

      {update.error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{resolveError(update.error).message}</AlertDescription>
        </Alert>
      )}

      <DetailsForm
        values={toDetailsFormValues(profile)}
        email={profile.email}
        isPending={update.isPending}
        onSubmit={async ({ phone, jobTitle, ...names }) =>
          toDetailsFormValues(
            await update.mutateAsync({
              ...names,
              ...(phone === undefined ? {} : { phone: phone || null }),
              ...(jobTitle === undefined ? {} : { jobTitle: jobTitle || null }),
            }),
          )
        }
      />
    </>
  );
}
