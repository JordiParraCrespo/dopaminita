import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../lib/utils';

/** One icon in a circle. It needs an `aria-label`, or `sr-only` words: nothing else says what it does. */
const iconButtonVariants = cva(
  "inline-flex shrink-0 items-center justify-center rounded-full border border-transparent text-ink-900 transition-[background-color,border-color,opacity,scale] duration-150 select-none active:scale-[0.94] disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        outline: 'border-border-default bg-transparent hover:bg-surface-hover',
        ghost: 'bg-transparent hover:bg-surface-hover',
        filled: 'bg-surface-sunken hover:bg-surface-hover',
      },
      size: {
        default: 'size-10',
        sm: "size-8.5 [&_svg:not([class*='size-'])]:size-4",
        lg: "size-12 [&_svg:not([class*='size-'])]:size-6",
      },
    },
    defaultVariants: {
      variant: 'ghost',
      size: 'default',
    },
  },
);

function IconButton({
  className,
  variant = 'ghost',
  size = 'default',
  render,
  nativeButton,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof iconButtonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="icon-button"
      className={cn(iconButtonVariants({ variant, size, className }))}
      render={render}
      nativeButton={nativeButton ?? render === undefined}
      {...props}
    />
  );
}

export { IconButton, iconButtonVariants };
