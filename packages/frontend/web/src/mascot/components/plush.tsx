import { cn } from '@dopaminita/design-system-web';

/**
 * One plush, moving. A reader who asked their device for less motion gets the
 * still. It says nothing a screen reader needs: whatever it is doing is written
 * beside it.
 */
export function Plush({
  clip,
  still,
  className,
}: {
  clip: string;
  still: string;
  className?: string;
}) {
  return (
    <picture>
      <source media="(prefers-reduced-motion: reduce)" srcSet={still} />
      <img src={clip} alt="" draggable={false} className={cn('select-none', className)} />
    </picture>
  );
}
