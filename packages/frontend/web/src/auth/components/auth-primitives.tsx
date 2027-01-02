import {
  Alert,
  AlertDescription,
  cn,
  Field,
  FieldError,
  FieldLabel,
  Separator,
} from '@dopaminita/design-system-web';
import { ArrowLeft } from '@dopaminita/design-system-web/icons';
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/** The address a screen is about. */
export function AuthEmailChip({ children }: { children: ReactNode }) {
  return (
    <div className="mb-6 inline-flex items-center gap-2 self-center rounded-full bg-secondary px-4 py-2 text-sm text-ink-900 [&>svg]:size-4 [&>svg]:text-ink-600">
      {children}
    </div>
  );
}

/** What to do when the email does not arrive. */
export function AuthNote({ children }: { children: ReactNode }) {
  return <p className="text-center text-sm leading-normal text-ink-600">{children}</p>;
}

export function AuthDivider({ label }: { label: string }) {
  return (
    <div className="my-6 flex items-center gap-3.5 text-sm text-ink-400">
      <Separator className="flex-1" />
      {label}
      <Separator className="flex-1" />
    </div>
  );
}

export function AuthBackLink({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();

  return (
    <Link
      to="/login"
      className="mt-7 inline-flex items-center gap-1.5 self-center text-sm text-ink-600 transition-colors hover:text-ink-900"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {children ?? t('auth.forgotPassword.backToSignIn')}
    </Link>
  );
}

/** The other way in, at the foot of a form. */
export function AuthFooterNote({ children }: { children: ReactNode }) {
  return <p className="mt-7 text-center text-sm text-ink-600">{children}</p>;
}

export function AuthFormError({ children }: { children: ReactNode }) {
  return (
    <Alert variant="destructive">
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}

/** A label, its control, and what is wrong with it. */
export function AuthField({
  label,
  htmlFor,
  error,
  className,
  children,
}: {
  label: ReactNode;
  htmlFor: string;
  error?: { message?: string };
  className?: string;
  children: ReactNode;
}) {
  return (
    <Field className={cn('gap-2', className)} data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={htmlFor}>{label}</FieldLabel>
      {children}
      <FieldError errors={[error]} />
    </Field>
  );
}
