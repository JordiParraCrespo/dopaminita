import { Card, cn, IconButton } from '@dopaminita/design-system-web';
import { Check, Copy } from '@dopaminita/design-system-web/icons';
import type { ComponentProps, ReactNode } from 'react';
import { useCopy } from '../../platform';

/** The title of a pane, and a line on what it is for. */
export function SectionHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-xl font-semibold text-ink-900">{title}</h2>
      {sub ? (
        <p className="mt-1.5 text-base leading-normal text-pretty text-ink-600">{sub}</p>
      ) : null}
    </div>
  );
}

/** Names a group of cards. */
export function GroupHeading({
  children,
  action,
  className,
}: {
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-2.5 flex items-center justify-between gap-4 px-1', className)}>
      <h3 className="text-sm font-medium text-ink-600">{children}</h3>
      {action}
    </div>
  );
}

/** A card of rows. The line between two rows is the card's: only it sees both. */
export function SectionCard({ className, ...props }: ComponentProps<'div'>) {
  return (
    <Card
      className={cn(
        'gap-0 py-0 [&>*+*]:border-t [&>*+*]:border-border-subtle [&>form>*+*]:border-t [&>form>*+*]:border-border-subtle',
        className,
      )}
      {...props}
    />
  );
}

/** One thing in a card: what it is, and what can be done about it. */
export function SectionRow({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex items-center gap-3.5 px-5 py-4', className)} {...props} />;
}

export function RowMeta({
  name,
  description,
  className,
}: {
  name: ReactNode;
  description?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex min-w-0 flex-1 flex-col gap-1', className)}>
      <div className="text-base font-medium text-ink-900">{name}</div>
      {description ? (
        <div className="text-sm leading-normal text-ink-600">{description}</div>
      ) : null}
    </div>
  );
}

/** The round tile a row's icon sits in. */
export function RowMedia({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      className={cn(
        'flex size-10 flex-none items-center justify-center rounded-full bg-secondary [&>svg]:size-5',
        className,
      )}
      {...props}
    />
  );
}

/** What is at the end of a row. It never shrinks: the text does. */
export function RowControl({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex flex-none items-center gap-2', className)} {...props} />;
}

/** A label beside its control, and above it where there is no room. */
export function FieldRow({
  label,
  htmlFor,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  htmlFor?: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-2.5 px-5 py-4 sm:flex-row sm:items-start sm:gap-6',
        className,
      )}
    >
      <div className="sm:w-40 sm:flex-none sm:pt-3">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-base font-medium text-ink-900">
            {label}
          </label>
        ) : (
          <div className="text-base font-medium text-ink-900">{label}</div>
        )}
        {hint ? <div className="mt-1 text-sm leading-normal text-ink-600">{hint}</div> : null}
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Where a card's own button is. */
export function CardFoot({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex justify-end gap-2.5 px-5 py-4', className)} {...props} />;
}

/**
 * Copies a value, and says so for a moment: a clipboard is silent, so without
 * it a copy that worked looks like a button that does not.
 */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const { copied, copy } = useCopy();

  return (
    <IconButton type="button" size="sm" aria-label={label} onClick={() => copy(value)}>
      {copied ? <Check className="size-4 text-status-active" /> : <Copy className="size-4" />}
    </IconButton>
  );
}
