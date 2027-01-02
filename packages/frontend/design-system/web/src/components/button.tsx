import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '../lib/utils';

/**
 * Every button is a pill. `default` is the one loud thing on a screen; most are
 * `secondary`, a step of lightness with no border. `blue` sends or says
 * something in the person's own name, as their bubbles do.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-base leading-none font-medium whitespace-nowrap transition-[background-color,border-color,color,opacity,scale] duration-150 select-none active:not-aria-[haspopup]:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4.5",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/88',
        blue: 'bg-bubble-own text-on-bubble-own hover:bg-bubble-own/88',
        secondary:
          'bg-surface-sunken text-foreground hover:bg-surface-hover aria-expanded:bg-surface-hover',
        outline:
          'border-border-default bg-transparent text-foreground hover:border-border-strong hover:bg-surface-hover aria-expanded:bg-surface-hover',
        ghost: 'text-foreground hover:bg-surface-hover aria-expanded:bg-surface-hover',
        destructive: 'bg-status-ended-bg text-destructive hover:bg-status-ended/24',
        link: 'rounded-sm text-accent-blue underline-offset-4 hover:underline',
      },
      size: {
        default:
          'h-10 gap-2 px-5 has-data-[icon=inline-end]:pr-4 has-data-[icon=inline-start]:pl-4',
        sm: "h-8.5 gap-1.5 px-3.5 text-sm has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3 [&_svg:not([class*='size-'])]:size-4",
        lg: 'h-13 gap-2.5 px-7 text-lg has-data-[icon=inline-end]:pr-6 has-data-[icon=inline-start]:pl-6',
        icon: 'size-10',
        'icon-sm': "size-8.5 [&_svg:not([class*='size-'])]:size-4",
        'icon-lg': "size-13 [&_svg:not([class*='size-'])]:size-5.5",
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

function Button({
  className,
  variant = 'default',
  size = 'default',
  render,
  nativeButton,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      render={render}
      nativeButton={nativeButton ?? render === undefined}
      {...props}
    />
  );
}

export { Button, buttonVariants };
