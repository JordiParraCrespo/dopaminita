import { Button, FieldGroup, Input } from '@dopaminita/design-system-web';
import { AuthField, AuthFormError, useZodResolver } from '@dopaminita/frontend-web';
import { type LoginDto, loginSchema } from '@dopaminita/shared/schemas/auth';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

/** Email and password. Props in, `onSubmit` out; the section above owns the mutation. */
export function SignInForm({
  isPending,
  error,
  onForgotPassword,
  onSubmit,
}: {
  isPending: boolean;
  /** The resolved failure message, if the last attempt failed. */
  error?: string;
  onForgotPassword: () => void;
  onSubmit: (values: LoginDto) => void;
}) {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginDto>({
    resolver: useZodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        {error ? <AuthFormError>{error}</AuthFormError> : null}

        <AuthField label={t('auth.email')} htmlFor="email" error={errors.email}>
          <Input
            {...register('email')}
            id="email"
            type="email"
            autoComplete="email"
            autoFocus
            placeholder={t('auth.emailPlaceholder')}
            aria-invalid={Boolean(errors.email)}
            disabled={isPending}
          />
        </AuthField>

        <AuthField label={t('auth.password')} htmlFor="password" error={errors.password}>
          <Input
            {...register('password')}
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder={t('auth.passwordPlaceholder')}
            aria-invalid={Boolean(errors.password)}
            disabled={isPending}
          />
        </AuthField>

        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={onForgotPassword}
            className="text-sm text-accent-blue transition-opacity hover:opacity-80"
          >
            {t('auth.login.forgotPassword')}
          </button>
        </div>

        <Button type="submit" disabled={isPending} size="lg">
          {isPending ? t('auth.login.submitting') : t('auth.login.submit')}
        </Button>
      </FieldGroup>
    </form>
  );
}
