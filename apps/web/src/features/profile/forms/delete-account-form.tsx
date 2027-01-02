import { Field, FieldError, FieldLabel, Input } from '@dopaminita/design-system-web';
import { useZodResolver } from '@dopaminita/frontend-web';
import { deleteAccountSchema } from '@dopaminita/shared/schemas/profile';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';

/**
 * What proves that they mean it: the password or, for an account that has none,
 * a word typed out. The dialog's footer button submits it.
 */
export function DeleteAccountForm({
  id,
  hasPassword,
  isPending,
  onSubmit,
}: {
  id: string;
  hasPassword: boolean;
  isPending: boolean;
  onSubmit: (password: string | undefined) => void;
}) {
  const { t } = useTranslation();
  const word = t('settings.account.deleteWord');
  const label = hasPassword
    ? t('settings.account.deletePassword')
    : t('settings.account.deleteTyped', { word });
  const schema = z.object({
    proof: hasPassword
      ? deleteAccountSchema.shape.password.unwrap()
      : z
          .string()
          .trim()
          .refine((typed) => typed.toUpperCase() === word, { message: label }),
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: useZodResolver(schema), defaultValues: { proof: '' } });

  return (
    <form
      id={id}
      noValidate
      onSubmit={handleSubmit(({ proof }) => onSubmit(hasPassword ? proof : undefined))}
    >
      <Field data-invalid={Boolean(errors.proof)}>
        <FieldLabel htmlFor={`${id}-proof`}>{label}</FieldLabel>
        <Input
          {...register('proof')}
          id={`${id}-proof`}
          type={hasPassword ? 'password' : 'text'}
          autoComplete={hasPassword ? 'current-password' : 'off'}
          aria-invalid={Boolean(errors.proof)}
          disabled={isPending}
        />
        <FieldError errors={[errors.proof]} />
      </Field>
    </form>
  );
}
