import { cva, type VariantProps } from 'class-variance-authority';
import { CircleAlert, CircleCheck, Info, type LucideIcon, TriangleAlert } from 'lucide-react';
import type * as React from 'react';

import { cn } from '../lib/utils';

const alertVariants = cva(
  'flex w-full items-start gap-3 rounded-2xl px-4 py-3.5 text-left text-sm leading-normal text-pretty text-ink-900 [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-card [&>svg]:text-ink-600',
        destructive: 'bg-status-ended-bg [&>svg]:text-status-ended',
        active: 'bg-status-active-bg [&>svg]:text-status-active',
        paused: 'bg-status-paused-bg [&>svg]:text-status-paused',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

const VARIANT_ICONS: Record<
  NonNullable<VariantProps<typeof alertVariants>['variant']>,
  LucideIcon
> = {
  default: Info,
  destructive: CircleAlert,
  active: CircleCheck,
  paused: TriangleAlert,
};

/** Something the reader has to know before going on. The colour is never the only sign of it. */
function Alert({
  className,
  variant,
  icon,
  children,
  ...props
}: React.ComponentProps<'div'> &
  VariantProps<typeof alertVariants> & {
    /** Takes the place of the variant's icon; `null` draws none. */
    icon?: LucideIcon | null;
  }) {
  const LeadingIcon = icon === null ? null : (icon ?? VARIANT_ICONS[variant ?? 'default']);

  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      {LeadingIcon ? <LeadingIcon aria-hidden="true" /> : null}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">{children}</div>
    </div>
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="alert-title" className={cn('font-semibold', className)} {...props} />;
}

function AlertDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return <div data-slot="alert-description" className={className} {...props} />;
}

export { Alert, AlertDescription, AlertTitle };
