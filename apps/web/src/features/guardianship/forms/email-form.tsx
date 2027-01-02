import { Button, Field, FieldError, FieldLabel, Input } from '@dopaminita/design-system-web';
import { useZodResolver } from '@dopaminita/frontend-web';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

const schema = z.object({ email: z.email().max(254) });

/** Where to write to a guardian who cannot, or will not, get notifications. */
export function EmailForm({
  isPending,
  onSubmit,
}: {
  isPending: boolean;
  onSubmit: (email: string) => void;
}) {
  const { t } = useTranslation();
  const { control, handleSubmit } = useForm({
    resolver: useZodResolver(schema),
    defaultValues: { email: '' },
  });

  return (
    <form
      noValidate
      className="flex flex-col gap-2.5"
      onSubmit={handleSubmit(({ email }) => onSubmit(email))}
    >
      <Controller
        control={control}
        name="email"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="guardian-email">{t('guardianship.alerts.email')}</FieldLabel>
            <Input
              {...field}
              id="guardian-email"
              type="email"
              autoComplete="email"
              placeholder={t('guardianship.alerts.emailPlaceholder')}
              aria-invalid={fieldState.invalid}
            />
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />
      <Button type="submit" variant="secondary" disabled={isPending} className="self-start">
        {t('guardianship.alerts.emailSave')}
      </Button>
    </form>
  );
}
