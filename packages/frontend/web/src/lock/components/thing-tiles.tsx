import { cn } from '@dopaminita/design-system-web';
import { ServiceIcon } from '../../services';
import type { ThingView } from '../lib/lock-views';

const SHOWN = 4;

/** The apps something is about, one over the other. */
export function ThingTiles({
  things,
  className,
}: {
  things: readonly ThingView[];
  /** The size of one tile. */
  className?: string;
}) {
  return (
    <span className="flex shrink-0 -space-x-3">
      {things.slice(0, SHOWN).map(({ id, service, name }) => (
        <ServiceIcon
          key={id}
          service={service}
          name={name}
          className={cn('ring-2 ring-card', className)}
        />
      ))}
    </span>
  );
}
