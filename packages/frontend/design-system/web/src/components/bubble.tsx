import { cva, type VariantProps } from 'class-variance-authority';
import type * as React from 'react';

import { cn } from '../lib/utils';

const bubbleVariants = cva(
  'w-fit max-w-[min(85%,36rem)] rounded-3xl px-4 py-3 text-md leading-snug text-pretty break-words',
  {
    variants: {
      side: {
        them: 'self-start bg-card text-ink-900',
        me: 'self-end bg-bubble-own text-on-bubble-own',
        // Somebody's words, repeated inside a card.
        quote: 'self-start bg-secondary text-ink-900',
      },
    },
    defaultVariants: {
      side: 'them',
    },
  },
);

/** One thing said in a chat. Its list is a flex column: the side is where it sits. */
function Bubble({
  className,
  side = 'them',
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof bubbleVariants>) {
  return (
    <div
      data-slot="bubble"
      data-side={side}
      className={cn(bubbleVariants({ side }), className)}
      {...props}
    />
  );
}

export { Bubble, bubbleVariants };
