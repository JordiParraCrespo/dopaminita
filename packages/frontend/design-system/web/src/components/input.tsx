import { Input as InputPrimitive } from '@base-ui/react/input';
import { cva, type VariantProps } from 'class-variance-authority';
import type * as React from 'react';

import { cn } from '../lib/utils';

/** A filled field with no border; the border appears when its value is refused. */
const inputVariants = cva(
  'w-full min-w-0 rounded-md border border-transparent bg-surface-sunken text-base text-ink-900 transition-[background-color,border-color] file:inline-flex file:border-0 file:bg-transparent file:font-medium file:text-foreground read-only:text-ink-600 placeholder:text-ink-400 hover:bg-surface-hover focus-visible:border-focus-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 aria-invalid:border-destructive',
  {
    variants: {
      size: {
        sm: 'h-8.5 px-3 text-sm file:h-6 file:text-sm',
        default: 'h-11 px-4 file:h-8 file:text-sm',
        lg: 'h-13 px-5 text-lg file:h-9 file:text-sm',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
);

function Input({
  className,
  type,
  size,
  ...props
}: Omit<React.ComponentProps<'input'>, 'size'> & VariantProps<typeof inputVariants>) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      data-size={size ?? 'default'}
      className={cn(inputVariants({ size }), className)}
      {...props}
    />
  );
}

export { Input, inputVariants };
