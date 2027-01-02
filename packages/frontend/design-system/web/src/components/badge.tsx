import { cva, type VariantProps } from 'class-variance-authority';
import type * as React from 'react';

import { cn } from '../lib/utils';

const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-full px-2.5 py-1 text-xs leading-none font-medium whitespace-nowrap [&>svg]:size-3 [&>svg]:shrink-0',
  {
    variants: {
      variant: {
        neutral: 'bg-secondary text-ink-600',
        active: 'bg-status-active-bg text-status-active',
        paused: 'bg-status-paused-bg text-status-paused',
        ended: 'bg-status-ended-bg text-status-ended',
        draft: 'bg-status-draft-bg text-status-draft',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
);

/** What state something is in, in a word. */
function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants>) {
  return (
    <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
