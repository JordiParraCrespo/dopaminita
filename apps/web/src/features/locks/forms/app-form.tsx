import {
  Alert,
  AlertDescription,
  Button,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  Input,
  Textarea,
} from '@dopaminita/design-system-web';
import { useZodResolver } from '@dopaminita/frontend-web';
import { createBlockSchema } from '@dopaminita/shared/schemas/lock';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { parseSites } from '@/features/locks/lib/parse-sites';

export interface AppValues {
  name: string;
  domains: string[];
}

/** What to block that is none of the known apps, or which sites one of them covers. */
export function AppForm({
  values,
  submitLabel,
  isPending,
  problem,
  onSubmit,
}: {
  values: AppValues;
  submitLabel: string;
  isPending: boolean;
  /** Why the last try did not get through. Already translated. */
  problem: string | null;
  onSubmit: (values: AppValues) => void;
}) {
  const { t } = useTranslation();

  // The sites are typed as text, so this is where they become a list, and where
  // the one that is not a site is named.
  const schema = z.object({
    name: createBlockSchema.shape.name,
    sites: z.string().superRefine((text, context) => {
      const { invalid } = parseSites(text);
      if (!invalid) return;
      context.addIssue({ code: 'custom', message: t('lock.apps.sitesInvalid', { site: invalid }) });
    }),
  });

  const { control, handleSubmit } = useForm({
    resolver: useZodResolver(schema),
    defaultValues: { name: values.name, sites: values.domains.join('\n') },
  });

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={handleSubmit(({ name, sites }) =>
        onSubmit({ name, domains: parseSites(sites).sites }),
      )}
    >
      <Controller
        control={control}
        name="name"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="app-name">{t('lock.apps.name')}</FieldLabel>
            <Input
              {...field}
              id="app-name"
              maxLength={60}
              autoComplete="off"
              placeholder={t('lock.apps.namePlaceholder')}
              aria-invalid={fieldState.invalid}
            />
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />
      <Controller
        control={control}
        name="sites"
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor="app-sites">{t('lock.apps.sites')}</FieldLabel>
            <Textarea
              {...field}
              id="app-sites"
              rows={3}
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder={t('lock.apps.sitesPlaceholder')}
              aria-invalid={fieldState.invalid}
            />
            <FieldDescription>{t('lock.apps.sitesHint')}</FieldDescription>
            <FieldError errors={[fieldState.error]} />
          </Field>
        )}
      />
      {problem ? (
        <Alert variant="destructive">
          <AlertDescription>{problem}</AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" variant="blue" size="lg" disabled={isPending}>
        {submitLabel}
      </Button>
    </form>
  );
}
