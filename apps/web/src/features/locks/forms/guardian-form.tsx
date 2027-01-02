import {
  Alert,
  AlertDescription,
  Button,
  Field,
  FieldError,
  FieldLabel,
  Input,
  ToggleGroup,
  ToggleGroupItem,
} from '@dopaminita/design-system-web';
import { useZodResolver } from '@dopaminita/frontend-web';
import { inviteGuardianSchema } from '@dopaminita/shared/schemas/guardian';
import { LOCALES, type Locale } from '@dopaminita/shared/schemas/profile';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { z } from 'zod';
import { CharacterPicker } from '@/features/locks/components/character-picker';

export type GuardianValues = z.output<typeof inviteGuardianSchema>;

/** Who a guardian is to the owner: a name, a plush, and the language to write to them in. */
export function GuardianForm({
  values,
  isNew,
  isPending,
  problem,
  onSubmit,
}: {
  values: GuardianValues;
  /** The language is asked once: after that it is the guardian's to change. */
  isNew: boolean;
  isPending: boolean;
  /** Why the last try did not get through. Already translated. */
  problem: string | null;
  onSubmit: (values: GuardianValues) => void;
}) {
  const { t } = useTranslation();
  const { control, handleSubmit } = useForm({
    resolver: useZodResolver(inviteGuardianSchema),
    defaultValues: values,
  });

  return (
    <form noValidate className="flex flex-col gap-6" onSubmit={handleSubmit(onSubmit)}>
      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="guardian-name">{t('lock.guardians.form.name')}</FieldLabel>
            <Input
              {...field}
              id="guardian-name"
              maxLength={40}
              autoComplete="off"
              placeholder={t('lock.guardians.form.namePlaceholder')}
              aria-invalid={fieldState.invalid}
            />
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />
      <Controller
        control={control}
        name="character"
        render={({ field }) => (
          <CharacterPicker
            name={field.name}
            label={t('lock.guardians.form.character')}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />
      {isNew ? (
        <Controller
          control={control}
          name="locale"
          render={({ field }) => (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-ink-600">{t('lock.guardians.form.language')}</span>
              <ToggleGroup
                aria-label={t('lock.guardians.form.language')}
                value={[field.value ?? LOCALES[0]]}
                onValueChange={([locale]) => locale && field.onChange(locale as Locale)}
              >
                {LOCALES.map((locale) => (
                  <ToggleGroupItem key={locale} value={locale}>
                    {t(`language.${locale}`)}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
          )}
        />
      ) : null}
      {problem ? (
        <Alert variant="destructive">
          <AlertDescription>{problem}</AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" variant="blue" size="lg" disabled={isPending}>
        {t(isNew ? 'lock.guardians.form.submit' : 'lock.guardians.form.save')}
      </Button>
    </form>
  );
}
