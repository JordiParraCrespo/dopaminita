import { cn } from '@dopaminita/design-system-web';
import { dopaminita, type Mood } from '@dopaminita/mascots/dopaminita';
import type { ReactNode } from 'react';
import { Plush } from './plush';

/** Dopaminita in her circle, with her name and what she is up to under it: the title of a page about her. */
export function MascotBadge({
  mood,
  name,
  status,
  className,
}: {
  mood: Mood;
  name: string;
  /** Already translated. */
  status?: ReactNode;
  className?: string;
}) {
  const { small, still } = dopaminita[mood];

  return (
    <div className={cn('flex flex-col items-center', className)}>
      <span className="flex size-18 items-end justify-center overflow-hidden rounded-full bg-surface-stage">
        <Plush clip={small} still={still} className="size-18" />
      </span>
      <div className="relative -mt-1.5 flex max-w-72 flex-col items-center gap-0.5 rounded-3xl bg-secondary/85 px-4 py-1.5 text-center backdrop-blur-xl">
        <h1 className="text-sm font-semibold text-ink-900">{name}</h1>
        {status ? (
          <span className="max-w-full truncate text-xs text-ink-600" role="status">
            {status}
          </span>
        ) : null}
      </div>
    </div>
  );
}
