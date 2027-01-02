import { Alert, AlertDescription, Button, FieldError, Input } from '@dopaminita/design-system-web';
import type { ProfileEntity } from '@dopaminita/frontend-consumer';
import {
  CardFoot,
  changedFields,
  DROP_TYPED,
  FieldRow,
  KEEP_TYPED,
  SectionCard,
  useZodResolver,
} from '@dopaminita/frontend-web';
import { updateProfileSchema } from '@dopaminita/shared/schemas/profile';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';

const detailsFormSchema = updateProfileSchema
  .pick({ firstName: true, lastName: true })
  .required({ firstName: true, lastName: true });

export type DetailsFormValues = z.infer<typeof detailsFormSchema>;

export function toDetailsFormValues(profile: ProfileEntity): DetailsFormValues {
  return { firstName: profile.firstName, lastName: profile.lastName };
}

/**
 * `values` is the saved profile: a refetch updates the fields nobody is editing
 * and leaves what was typed, and Save sends only what differs from it, so
 * neither side undoes the other's edit.
 */
export function DetailsForm({
  values,
  email,
  isPending,
  problem,
  onSubmit,
}: {
  values: DetailsFormValues;
  /** Shown read-only: the address is the account's identity. */
  email: string;
  isPending: boolean;
  /** Why the last save did not get through. Already translated. */
  problem: string | null;
  /** Resolves with the profile as it was stored; rejects when the request fails. */
  onSubmit: (changes: Partial<DetailsFormValues>) => Promise<DetailsFormValues>;
}) {
  const { t } = useTranslation();

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<DetailsFormValues>({
    resolver: useZodResolver(detailsFormSchema),
    values,
    resetOptions: KEEP_TYPED,
  });

  const submit = handleSubmit(async (next) => {
    const changes = changedFields(values, next);
    try {
      // Only space around a value, or what another device already saved, is
      // nothing to send.
      const stored = Object.keys(changes).length > 0 ? await onSubmit(changes) : values;
      reset(stored, DROP_TYPED);
    } catch {
      // `problem` says why; the edits stay for another attempt.
    }
  });

  return (
    <form onSubmit={submit} noValidate>
      <SectionCard>
        <FieldRow label={t('settings.profile.firstName')} htmlFor="profile-first-name">
          <Controller
            control={control}
            name="firstName"
            render={({ field }) => (
              <Input
                {...field}
                id="profile-first-name"
                autoComplete="given-name"
                aria-invalid={Boolean(errors.firstName)}
                disabled={isPending}
              />
            )}
          />
          <FieldError errors={[errors.firstName]} />
        </FieldRow>

        <FieldRow label={t('settings.profile.lastName')} htmlFor="profile-last-name">
          <Controller
            control={control}
            name="lastName"
            render={({ field }) => (
              <Input
                {...field}
                id="profile-last-name"
                autoComplete="family-name"
                aria-invalid={Boolean(errors.lastName)}
                disabled={isPending}
              />
            )}
          />
          <FieldError errors={[errors.lastName]} />
        </FieldRow>

        <FieldRow label={t('settings.profile.email')} htmlFor="profile-email">
          <Input id="profile-email" type="email" value={email} readOnly />
          <p className="mt-2 text-sm text-ink-400">{t('settings.profile.emailHint')}</p>
        </FieldRow>

        {problem ? (
          <div className="px-5 py-4">
            <Alert variant="destructive">
              <AlertDescription>{problem}</AlertDescription>
            </Alert>
          </div>
        ) : null}

        <CardFoot>
          <Button
            type="button"
            variant="ghost"
            disabled={!isDirty || isPending}
            onClick={() => reset(values, DROP_TYPED)}
          >
            {t('settings.profile.cancel')}
          </Button>
          <Button type="submit" variant="blue" disabled={!isDirty || isPending}>
            {t('settings.profile.save')}
          </Button>
        </CardFoot>
      </SectionCard>
    </form>
  );
}
