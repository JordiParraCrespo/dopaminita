import { Alert, AlertDescription, Button, FieldError, Input } from '@dopaminita/design-system-web';
import { CardFoot, FieldRow, SectionCard, useZodResolver } from '@dopaminita/frontend-web';
import { changeOwnPasswordSchema } from '@dopaminita/shared/schemas/profile';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

const passwordFormBase = changeOwnPasswordSchema
  .pick({ currentPassword: true, newPassword: true })
  .extend({ confirmPassword: z.string().min(8) });

export type PasswordFormValues = z.infer<typeof passwordFormBase>;

const EMPTY_FORM: PasswordFormValues = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

export function PasswordForm({
  isPending,
  problem,
  onSubmit,
}: {
  isPending: boolean;
  /** Why the last try did not get through. Already translated. */
  problem: string | null;
  /** Resolves once the password is changed; rejects when the request fails. */
  onSubmit: (values: PasswordFormValues) => Promise<void>;
}) {
  const { t } = useTranslation();

  // "The two must match" is the one rule whose meaning cannot be recovered from
  // a Zod issue code, so it carries its own message — built inside the
  // component because that is where a translated `t` exists.
  const schema = passwordFormBase.refine(
    (values) => values.newPassword === values.confirmPassword,
    { message: t('settings.password.mismatch'), path: ['confirmPassword'] },
  );

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PasswordFormValues>({
    resolver: useZodResolver(schema),
    defaultValues: EMPTY_FORM,
  });

  const submit = handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch {
      // `problem` says why; the fields stay for another attempt.
      return;
    }
    // The fields are cleared, not left filled: the card is done, and a
    // password sitting in a form is a password sitting in the DOM.
    reset(EMPTY_FORM);
  });

  return (
    <form onSubmit={submit} noValidate>
      <SectionCard>
        <FieldRow label={t('settings.password.current')} htmlFor="current-password">
          <Controller
            control={control}
            name="currentPassword"
            render={({ field }) => (
              <Input
                {...field}
                id="current-password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                aria-invalid={Boolean(errors.currentPassword)}
                disabled={isPending}
              />
            )}
          />
          <FieldError errors={[errors.currentPassword]} />
        </FieldRow>

        <FieldRow
          label={t('settings.password.new')}
          htmlFor="new-password"
          hint={t('settings.password.newDescription')}
        >
          <Controller
            control={control}
            name="newPassword"
            render={({ field }) => (
              <Input
                {...field}
                id="new-password"
                type="password"
                autoComplete="new-password"
                placeholder={t('settings.password.newPlaceholder')}
                aria-invalid={Boolean(errors.newPassword)}
                disabled={isPending}
              />
            )}
          />
          <FieldError errors={[errors.newPassword]} />
        </FieldRow>

        <FieldRow label={t('settings.password.confirm')} htmlFor="confirm-password">
          <Controller
            control={control}
            name="confirmPassword"
            render={({ field }) => (
              <Input
                {...field}
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                placeholder={t('settings.password.confirmPlaceholder')}
                aria-invalid={Boolean(errors.confirmPassword)}
                disabled={isPending}
              />
            )}
          />
          <FieldError errors={[errors.confirmPassword]} />
        </FieldRow>

        {problem ? (
          <div className="px-5 py-4">
            <Alert variant="destructive">
              <AlertDescription>{problem}</AlertDescription>
            </Alert>
          </div>
        ) : null}

        <CardFoot>
          <Button type="submit" variant="blue" disabled={isPending}>
            {t('settings.password.submit')}
          </Button>
        </CardFoot>
      </SectionCard>
    </form>
  );
}
